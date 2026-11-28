/**
 * Browser client for the clinic's SignpostCare relay.
 *
 * The bot never talks to an AI provider directly: a provider key can't live in a
 * patient's browser, and a direct call would expose the person's IP to the provider.
 * Instead it POSTs one typed task to the clinic's own stateless relay
 * (see /relay), which owns the prompts and the key.
 *
 * Every AI feature is an optional enhancement. Callers must treat any thrown
 * RelayClientError as "keep the deterministic text" and carry on.
 */
import { type z } from "zod";
import { AGE_CAP } from "../constants";
import type { Demographics } from "../schema";
import {
  RelayErrorSchema,
  RelayRequestSchema,
  RelayResponseSchemas,
  type BandedDemographics,
  type RelayError,
  type RelayRequest,
  type RelayResponse,
  type RelayTask,
} from "./protocol";

export type RelayClientErrorCode =
  RelayError["error"] | "network" | "timeout" | "aborted" | "invalid_response";

export class RelayClientError extends Error {
  code: RelayClientErrorCode;

  constructor(code: RelayClientErrorCode, message?: string) {
    super(message ?? code);
    this.name = "RelayClientError";
    this.code = code;
  }
}

export const DEFAULT_RELAY_TIMEOUT_MS = 8000;

/** Plain http is only tolerated for local development relays. */
function relayEndpoint(relayUrl: string): string {
  let url: URL;
  try {
    url = new URL(relayUrl);
  } catch {
    throw new RelayClientError("bad_request", "Relay URL is not a valid URL.");
  }
  const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";
  if (url.protocol !== "https:" && !(url.protocol === "http:" && local)) {
    throw new RelayClientError("bad_request", "Relay URL must use https.");
  }
  if (url.username || url.password || url.search || url.hash) {
    throw new RelayClientError("bad_request", "Relay URL must not carry credentials or a query.");
  }
  return `${url.origin}${url.pathname.replace(/\/+$/, "")}/v1/task`;
}

/**
 * Send one task to the relay and return the validated result.
 *
 * Only a request that passes the strict protocol schema is ever sent, so no
 * field outside the contract (and therefore no identifier) can leave the tab.
 */
export async function callRelay<T extends RelayTask>(
  relayUrl: string,
  req: Extract<RelayRequest, { task: T }>,
  opts: { signal?: AbortSignal; timeoutMs?: number } = {},
): Promise<RelayResponse<T>> {
  const endpoint = relayEndpoint(relayUrl);

  const parsedReq = RelayRequestSchema.safeParse(req);
  if (!parsedReq.success) {
    throw new RelayClientError("bad_request", "Request does not match the relay protocol.");
  }
  if (opts.signal?.aborted) throw new RelayClientError("aborted");

  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, opts.timeoutMs ?? DEFAULT_RELAY_TIMEOUT_MS);
  const onCallerAbort = () => controller.abort();
  opts.signal?.addEventListener("abort", onCallerAbort, { once: true });

  try {
    let res: Response;
    try {
      res = await fetch(endpoint, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(parsedReq.data),
        // No cookies, no referrer (the page URL can say which clinic page the
        // person was on), no caching of health-related responses.
        credentials: "omit",
        referrerPolicy: "no-referrer",
        cache: "no-store",
        mode: "cors",
        signal: controller.signal,
      });
    } catch {
      if (timedOut) throw new RelayClientError("timeout");
      if (opts.signal?.aborted) throw new RelayClientError("aborted");
      throw new RelayClientError("network");
    }

    let body: unknown;
    try {
      body = await res.json();
    } catch {
      if (timedOut) throw new RelayClientError("timeout");
      if (opts.signal?.aborted) throw new RelayClientError("aborted");
      throw new RelayClientError("invalid_response");
    }

    if (!res.ok) {
      const err = RelayErrorSchema.safeParse(body);
      if (err.success) throw new RelayClientError(err.data.error, err.data.message);
      throw new RelayClientError("invalid_response", `Relay returned HTTP ${res.status}.`);
    }

    // Indexing the schema map by a generic key widens to the union; the task
    // discriminant guarantees the schema matches T.
    const schema = RelayResponseSchemas[parsedReq.data.task] as unknown as z.ZodType<
      RelayResponse<T>
    >;
    const out = schema.safeParse(body);
    if (!out.success) throw new RelayClientError("invalid_response");
    return out.data;
  } finally {
    clearTimeout(timer);
    opts.signal?.removeEventListener("abort", onCallerAbort);
  }
}

type AgeBand = NonNullable<BandedDemographics["ageBand"]>;
type BmiBand = NonNullable<BandedDemographics["bmiBand"]>;

function ageBand(age: number): AgeBand {
  if (age >= AGE_CAP) return "90+";
  if (age < 1) return "0-1";
  if (age < 5) return "1-4";
  if (age < 13) return "5-12";
  if (age < 18) return "13-17";
  if (age < 30) return "18-29";
  if (age < 45) return "30-44";
  if (age < 65) return "45-64";
  return "65-89";
}

function bmiBand(bmi: number): BmiBand {
  if (bmi < 18.5) return "<18.5";
  if (bmi < 25) return "18.5-24.9";
  if (bmi < 30) return "25-29.9";
  if (bmi < 35) return "30-34.9";
  if (bmi < 40) return "35-39.9";
  return "40+";
}

/**
 * Coarsen demographics before they leave the browser: exact age, height and
 * weight never reach the relay. BMI is omitted for known minors because adult
 * BMI cut-offs don't apply to children (they use growth percentiles).
 */
export function toBandedDemographics(d: Demographics): BandedDemographics {
  const out: BandedDemographics = {};
  if (typeof d.age === "number" && Number.isFinite(d.age) && d.age >= 0) {
    out.ageBand = ageBand(d.age);
  }
  if (d.sex) out.sex = d.sex;
  const isMinor = typeof d.age === "number" && d.age < 18;
  if (
    !isMinor &&
    typeof d.heightCm === "number" &&
    typeof d.weightKg === "number" &&
    d.heightCm > 0 &&
    d.weightKg > 0
  ) {
    const m = d.heightCm / 100;
    const bmi = d.weightKg / (m * m);
    if (Number.isFinite(bmi)) out.bmiBand = bmiBand(bmi);
  }
  return out;
}
