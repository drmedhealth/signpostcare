/**
 * Relay configuration. Every value comes from the deployment environment
 * (wrangler vars/secrets, Render env, docker -e). Nothing is read from requests.
 */

/** Cloudflare Rate Limiting binding (declared here to avoid a global workers-types dependency). */
export interface RateLimitBinding {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

export interface RelayEnv {
  /** "anthropic" (default) or "openai-compatible". */
  PROVIDER?: string;
  /** The clinic's provider key. Secret: set with `wrangler secret put API_KEY`. */
  API_KEY?: string;
  /** Model id. Defaults to claude-haiku-5-5 for anthropic; required for openai-compatible. */
  MODEL?: string;
  /** Base URL for openai-compatible providers, e.g. https://api.openai.com/v1 */
  OPENAI_BASE_URL?: string;
  /** Comma-separated exact origins allowed to call the relay. Empty = nobody. */
  ALLOWED_ORIGINS?: string;
  /** Kill switch: "true"/"1" makes every task return 503 `disabled`. */
  DISABLED?: string;
  /** Per-client request budget per minute (default 20). */
  MAX_REQUESTS_PER_MINUTE?: string;
  /** Anthropic only: output_config.effort (default "low"; "none" omits it for older models). */
  ANTHROPIC_EFFORT?: string;
  /** Optional Cloudflare Rate Limiting binding. */
  RATE_LIMITER?: RateLimitBinding;
}

export type ProviderName = "anthropic" | "openai-compatible";

/**
 * Fast, inexpensive default: these tasks are short rewrites, not hard reasoning.
 * openai-compatible has no default because model names differ per vendor; MODEL is required.
 */
export const DEFAULT_MODELS: Record<ProviderName, string> = {
  anthropic: "claude-haiku-5-5",
  "openai-compatible": "",
};

export const DEFAULT_MAX_REQUESTS_PER_MINUTE = 20;

export interface RelayConfig {
  provider: ProviderName;
  model: string;
  apiKey: string | undefined;
  openaiBaseUrl: string | undefined;
  allowedOrigins: ReadonlySet<string>;
  disabled: boolean;
  maxRequestsPerMinute: number;
  anthropicEffort: "low" | "medium" | "high" | null;
}

const truthy = (v: string | undefined) => /^(1|true|yes|on)$/i.test((v ?? "").trim());

/** Origins compare as scheme://host[:port] with no trailing slash. */
export function normalizeOrigin(origin: string): string {
  return origin.trim().replace(/\/+$/, "").toLowerCase();
}

export function readConfig(env: RelayEnv): RelayConfig {
  const provider: ProviderName =
    (env.PROVIDER ?? "").trim().toLowerCase() === "openai-compatible"
      ? "openai-compatible"
      : "anthropic";
  const rpm = Number.parseInt(env.MAX_REQUESTS_PER_MINUTE ?? "", 10);
  const effortRaw = (env.ANTHROPIC_EFFORT ?? "low").trim().toLowerCase();
  const anthropicEffort =
    effortRaw === "none"
      ? null
      : effortRaw === "medium" || effortRaw === "high"
        ? effortRaw
        : "low";
  return {
    provider,
    model: env.MODEL?.trim() || DEFAULT_MODELS[provider],
    apiKey: env.API_KEY?.trim() || undefined,
    openaiBaseUrl: env.OPENAI_BASE_URL?.trim() || undefined,
    allowedOrigins: new Set(
      (env.ALLOWED_ORIGINS ?? "")
        .split(",")
        .map(normalizeOrigin)
        .filter((o) => o.length > 0 && o !== "*" && o !== "null"),
    ),
    disabled: truthy(env.DISABLED),
    maxRequestsPerMinute:
      Number.isFinite(rpm) && rpm > 0 ? Math.min(rpm, 10_000) : DEFAULT_MAX_REQUESTS_PER_MINUTE,
    anthropicEffort,
  };
}
