export type FetchLike = typeof fetch;

export interface GenerateInput {
  system: string;
  user: string;
  schemaName: string;
  schema: Record<string, unknown>;
  maxTokens: number;
  signal: AbortSignal;
}

export interface Provider {
  readonly name: string;
  readonly model: string;
  /** Returns the model's raw JSON text. Throws ProviderError on failure. */
  generate(input: GenerateInput): Promise<string>;
}

/**
 * `upstream`: the provider call failed (network, 4xx/5xx, timeout).
 * `output`: the call succeeded but produced no usable answer (refusal,
 * truncation, empty), which counts as an invalid attempt and may be retried.
 */
export class ProviderError extends Error {
  constructor(
    readonly kind: "upstream" | "output",
    message: string,
  ) {
    super(message);
    this.name = "ProviderError";
  }
}

/** The only User-Agent the relay ever sends upstream. */
export const RELAY_USER_AGENT = "signpostcare-relay";

/** Per-attempt upstream timeout. */
export const UPSTREAM_TIMEOUT_MS = 20_000;
