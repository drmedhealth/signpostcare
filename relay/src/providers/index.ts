import { type RelayConfig } from "../env";
import { anthropicProvider } from "./anthropic";
import { openAICompatibleProvider } from "./openai-compatible";
import { type FetchLike, type Provider } from "./types";

export { ProviderError, RELAY_USER_AGENT, type FetchLike, type Provider } from "./types";

/** Returns null when the relay is not fully configured (treated as disabled). */
export function createProvider(config: RelayConfig, fetchImpl?: FetchLike): Provider | null {
  if (!config.apiKey || !config.model) return null;
  if (config.provider === "openai-compatible") {
    if (!config.openaiBaseUrl) return null;
    return openAICompatibleProvider({
      apiKey: config.apiKey,
      model: config.model,
      baseUrl: config.openaiBaseUrl,
      ...(fetchImpl ? { fetch: fetchImpl } : {}),
    });
  }
  return anthropicProvider({
    apiKey: config.apiKey,
    model: config.model,
    effort: config.anthropicEffort,
    ...(fetchImpl ? { fetch: fetchImpl } : {}),
  });
}
