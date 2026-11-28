import Anthropic from "@anthropic-ai/sdk";
import {
  ProviderError,
  RELAY_USER_AGENT,
  UPSTREAM_TIMEOUT_MS,
  type FetchLike,
  type GenerateInput,
  type Provider,
} from "./types";

export interface AnthropicProviderOptions {
  apiKey: string;
  model: string;
  /** output_config.effort; null omits it (for models that don't support effort). */
  effort: "low" | "medium" | "high" | null;
  fetch?: FetchLike;
}

/**
 * Claude via the official SDK and the Messages API, with structured output
 * (output_config.format json_schema) so the reply is JSON in the task's shape.
 *
 * The SDK builds every upstream request from scratch; nothing from the
 * browser's request (headers, IP) is ever passed to it. We also replace the
 * SDK's default User-Agent and platform headers with one generic value so the
 * relay's own runtime isn't fingerprinted either.
 */
export function anthropicProvider(opts: AnthropicProviderOptions): Provider {
  const client = new Anthropic({
    apiKey: opts.apiKey,
    // One retry for transient 429/5xx; the relay adds its own single retry
    // only for invalid output.
    maxRetries: 1,
    timeout: UPSTREAM_TIMEOUT_MS,
    ...(opts.fetch ? { fetch: opts.fetch } : {}),
    defaultHeaders: {
      "User-Agent": RELAY_USER_AGENT,
      "X-Stainless-Lang": null,
      "X-Stainless-Package-Version": null,
      "X-Stainless-OS": null,
      "X-Stainless-Arch": null,
      "X-Stainless-Runtime": null,
      "X-Stainless-Runtime-Version": null,
      "X-Stainless-Retry-Count": null,
      "X-Stainless-Timeout": null,
    },
  });

  return {
    name: "anthropic",
    model: opts.model,
    async generate(input: GenerateInput): Promise<string> {
      let response: Anthropic.Message;
      try {
        response = await client.messages.create(
          {
            model: opts.model,
            max_tokens: input.maxTokens,
            system: input.system,
            messages: [{ role: "user", content: input.user }],
            output_config: {
              ...(opts.effort ? { effort: opts.effort } : {}),
              format: { type: "json_schema", schema: input.schema },
            },
          },
          { signal: input.signal },
        );
      } catch (err) {
        if (err instanceof Anthropic.APIError) {
          throw new ProviderError("upstream", `anthropic status ${err.status ?? "network"}`);
        }
        throw new ProviderError("upstream", "anthropic request failed");
      }

      // Check stop_reason before reading content: a refusal or truncation is
      // not a usable answer even if some text came back.
      if (response.stop_reason === "refusal") throw new ProviderError("output", "refusal");
      if (response.stop_reason === "max_tokens") throw new ProviderError("output", "truncated");

      // Content may start with (empty) thinking blocks; read text by type.
      const text = response.content
        .filter((b): b is Anthropic.TextBlock => b.type === "text")
        .map((b) => b.text)
        .join("");
      if (!text.trim()) throw new ProviderError("output", "empty");
      return text;
    },
  };
}
