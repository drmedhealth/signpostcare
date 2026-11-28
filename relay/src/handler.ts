/**
 * Platform-agnostic relay core: Web-standard Request in, Response out.
 * Used by the Cloudflare Worker (worker.ts) and the Node server (node.ts).
 *
 * Privacy posture:
 * - Nothing is logged. There is deliberately no console call in this file.
 * - The upstream request is built from scratch by the provider; no client
 *   header (IP, X-Forwarded-For, User-Agent, cookies, Origin) is forwarded.
 * - Responses are never cacheable.
 */
import {
  PROTOCOL_VERSION,
  RelayRequestSchema,
  type RelayError,
  type RelayRequest,
  type RelayTask,
} from "./shared/protocol";
import { normalizeOrigin, readConfig, type RelayConfig, type RelayEnv } from "./env";
import { buildPrompt, validateOutput } from "./prompts";
import { createProvider, ProviderError, type FetchLike } from "./providers";
import { allowRequest, TokenBuckets } from "./ratelimit";

export type { RelayEnv } from "./env";

export const MAX_BODY_BYTES = 16 * 1024;
export const TASKS: readonly RelayTask[] = [
  "localize-question",
  "explain-outcome",
  "clinician-narrative",
];

export interface HandlerDeps {
  /** Upstream fetch (tests inject a mock). */
  fetch?: FetchLike;
  /** Client IP as seen by the platform. Used only to derive a hashed rate-limit key. */
  clientIp?: string;
  now?: () => number;
  buckets?: TokenBuckets;
}

// Per-isolate/process buckets, one set per configured limit.
const sharedBuckets = new Map<number, TokenBuckets>();
function bucketsFor(perMinute: number): TokenBuckets {
  let b = sharedBuckets.get(perMinute);
  if (!b) {
    b = new TokenBuckets(perMinute);
    sharedBuckets.set(perMinute, b);
  }
  return b;
}

const BASE_HEADERS: Record<string, string> = {
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
  "referrer-policy": "no-referrer",
  vary: "Origin",
};

function corsHeaders(origin: string | null): Record<string, string> {
  return origin ? { "access-control-allow-origin": origin } : {};
}

function json(body: unknown, status: number, origin: string | null, extra = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...BASE_HEADERS,
      ...corsHeaders(origin),
      "content-type": "application/json; charset=utf-8",
      ...extra,
    },
  });
}

const MESSAGES: Record<RelayError["error"], string> = {
  bad_request: "The request was not accepted.",
  forbidden_origin: "This site is not allowed to use this relay.",
  rate_limited: "Too many requests. Please try again shortly.",
  upstream_error: "The AI provider could not be reached.",
  invalid_output: "The AI provider returned an unusable answer.",
  disabled: "AI features are turned off on this relay.",
};

function error(
  code: RelayError["error"],
  status: number,
  origin: string | null,
  extra?: Record<string, string>,
): Response {
  const body: RelayError = { error: code, message: MESSAGES[code] };
  return json(body, status, origin, extra);
}

/** Returns the request origin if it is on the allowlist, else null. */
function allowedOrigin(request: Request, config: RelayConfig): string | null {
  const origin = request.headers.get("origin");
  if (!origin) return null;
  return config.allowedOrigins.has(normalizeOrigin(origin)) ? origin : null;
}

/** Reads at most MAX_BODY_BYTES; returns null when the body is larger. */
async function readLimitedBody(request: Request): Promise<string | null> {
  const declared = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) return null;
  if (!request.body) return "";
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_BODY_BYTES) {
      await reader.cancel().catch(() => undefined);
      return null;
    }
    chunks.push(value);
  }
  const buf = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    buf.set(c, offset);
    offset += c.byteLength;
  }
  return new TextDecoder("utf-8", { fatal: true }).decode(buf);
}

export async function handleRequest(
  request: Request,
  env: RelayEnv,
  deps: HandlerDeps = {},
): Promise<Response> {
  const config = readConfig(env);
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "") || "/";
  const origin = allowedOrigin(request, config);

  if (path === "/v1/health") {
    if (request.method === "OPTIONS") return preflight(request, origin, "GET, OPTIONS");
    if (request.method !== "GET") return methodNotAllowed(origin, "GET, OPTIONS");
    // Never includes the key or anything derived from it.
    return json(
      {
        ok: !config.disabled && createProvider(config) !== null,
        protocol: PROTOCOL_VERSION,
        provider: config.provider,
        model: config.model || null,
        tasks: TASKS,
      },
      200,
      origin,
    );
  }

  if (path !== "/v1/task") {
    return json({ error: "not_found" }, 404, origin);
  }

  if (request.method === "OPTIONS") return preflight(request, origin, "POST, OPTIONS");
  if (request.method !== "POST") return methodNotAllowed(origin, "POST, OPTIONS");

  // A browser always sends Origin on a cross-origin POST. Missing or unknown
  // origins are refused so the clinic's key only serves the clinic's sites.
  if (!origin) return error("forbidden_origin", 403, null);

  const provider = config.disabled ? null : createProvider(config, deps.fetch);
  if (!provider || !config.apiKey) return error("disabled", 503, origin);

  const now = (deps.now ?? Date.now)();
  const allowed = await allowRequest({
    ip: deps.clientIp,
    secret: config.apiKey,
    now,
    buckets: deps.buckets ?? bucketsFor(config.maxRequestsPerMinute),
    ...(env.RATE_LIMITER ? { binding: env.RATE_LIMITER } : {}),
  });
  if (!allowed) return error("rate_limited", 429, origin, { "retry-after": "60" });

  const contentType = (request.headers.get("content-type") ?? "").toLowerCase();
  if (!contentType.startsWith("application/json")) return error("bad_request", 415, origin);

  let raw: string | null;
  try {
    raw = await readLimitedBody(request);
  } catch {
    return error("bad_request", 400, origin);
  }
  if (raw === null) return error("bad_request", 413, origin);

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return error("bad_request", 400, origin);
  }
  // Strict schema: unknown keys (e.g. a "system" or "prompt" override) are
  // rejected. The generic message never echoes the input.
  const parsed = RelayRequestSchema.safeParse(body);
  if (!parsed.success) return error("bad_request", 400, origin);

  return runTask(parsed.data, provider, origin, request.signal);
}

async function runTask(
  req: RelayRequest,
  provider: NonNullable<ReturnType<typeof createProvider>>,
  origin: string,
  signal: AbortSignal,
): Promise<Response> {
  const prompt = buildPrompt(req);
  // One retry on invalid output; upstream failures are not retried here (the
  // SDK already retried transient errors once).
  for (let attempt = 0; attempt < 2; attempt++) {
    let text: string;
    try {
      text = await provider.generate({
        system: prompt.system,
        user: prompt.user,
        schemaName: prompt.schemaName,
        schema: prompt.schema,
        maxTokens: prompt.maxTokens,
        signal,
      });
    } catch (err) {
      if (err instanceof ProviderError && err.kind === "output") continue;
      return error("upstream_error", 502, origin);
    }
    const result = validateOutput(req, text);
    if (result.ok) return json(result.value, 200, origin);
  }
  return error("invalid_output", 502, origin);
}

function preflight(request: Request, origin: string | null, methods: string): Response {
  if (!origin) return error("forbidden_origin", 403, null);
  const requested = (request.headers.get("access-control-request-headers") ?? "")
    .split(",")
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean);
  if (requested.some((h) => h !== "content-type")) return error("bad_request", 400, origin);
  return new Response(null, {
    status: 204,
    headers: {
      ...BASE_HEADERS,
      ...corsHeaders(origin),
      "access-control-allow-methods": methods,
      "access-control-allow-headers": "content-type",
      "access-control-max-age": "600",
    },
  });
}

function methodNotAllowed(origin: string | null, allow: string): Response {
  return json({ error: "method_not_allowed" }, 405, origin, { allow });
}
