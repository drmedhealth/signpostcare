import { vi } from "vitest";
import { PROTOCOL_VERSION, type RelayRequest } from "../src/shared/protocol";
import { type RelayEnv } from "../src/env";
import { handleRequest, type HandlerDeps } from "../src/handler";
import { TokenBuckets } from "../src/ratelimit";

export const ORIGIN = "https://clinic.example.org";
export const SECRET = "sk-test-secret-key-do-not-leak";

export const baseEnv: RelayEnv = {
  API_KEY: SECRET,
  ALLOWED_ORIGINS: `${ORIGIN}, https://www.clinic.example.org/`,
};

export const localizeReq: Extract<RelayRequest, { task: "localize-question" }> = {
  v: PROTOCOL_VERSION,
  task: "localize-question",
  locale: "es",
  question: {
    prompt: "Where is the pain?",
    options: [
      { id: "head", label: "Head" },
      { id: "chest", label: "Chest", hint: "Front of the body" },
    ],
  },
};

export const explainReq: Extract<RelayRequest, { task: "explain-outcome" }> = {
  v: PROTOCOL_VERSION,
  task: "explain-outcome",
  locale: "en",
  packTitle: "Headache",
  outcome: {
    title: "See a neurologist",
    explanation: "A neurologist can look at headaches like the ones you described.",
    urgency: "within-days",
  },
  demographics: { ageBand: "30-44", sex: "female" },
  answered: [{ prompt: "How long has it lasted?", answers: ["More than a week"] }],
};

export const narrativeReq: Extract<RelayRequest, { task: "clinician-narrative" }> = {
  v: PROTOCOL_VERSION,
  task: "clinician-narrative",
  packTitle: "Headache",
  demographics: { ageBand: "30-44" },
  answered: [{ prompt: "How long?", answers: ["2 days"] }],
  redFlagsPositive: [],
  redFlagsScreenedNegative: ["Worst headache of life"],
  suggestion: { specialty: "Neurology", urgency: "within-days" },
};

/** An Anthropic Messages API response carrying `text` as its only text block. */
export function anthropicReply(text: string, stopReason = "end_turn"): Response {
  return new Response(
    JSON.stringify({
      id: "msg_test",
      type: "message",
      role: "assistant",
      model: "claude-haiku-5-5",
      content: [
        { type: "thinking", thinking: "", signature: "sig" },
        { type: "text", text },
      ],
      stop_reason: stopReason,
      stop_sequence: null,
      usage: { input_tokens: 10, output_tokens: 10 },
    }),
    { status: 200, headers: { "content-type": "application/json" } },
  );
}

export interface Captured {
  url: string;
  headers: Headers;
  body: Record<string, unknown>;
}

/** Upstream fetch mock that replies with each queued responder in turn (last one repeats). */
export function upstream(...replies: Array<() => Response>) {
  const calls: Captured[] = [];
  const fn = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    calls.push({
      url,
      headers: new Headers(init?.headers),
      body: JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>,
    });
    const reply = replies[Math.min(calls.length - 1, replies.length - 1)];
    if (!reply) throw new Error("no reply queued");
    return reply();
  });
  return { fetch: fn as unknown as typeof fetch, calls, fn };
}

export function post(
  body: unknown,
  opts: { origin?: string | null; headers?: Record<string, string>; raw?: string } = {},
): Request {
  const headers: Record<string, string> = { "content-type": "application/json", ...opts.headers };
  const origin = opts.origin === undefined ? ORIGIN : opts.origin;
  if (origin) headers.origin = origin;
  return new Request("https://relay.example.org/v1/task", {
    method: "POST",
    headers,
    body: opts.raw ?? JSON.stringify(body),
  });
}

export function call(req: Request, env: RelayEnv = baseEnv, deps: HandlerDeps = {}) {
  return handleRequest(req, env, {
    buckets: new TokenBuckets(1000),
    clientIp: "203.0.113.7",
    ...deps,
  });
}
