import {
  ProviderError,
  RELAY_USER_AGENT,
  UPSTREAM_TIMEOUT_MS,
  type FetchLike,
  type GenerateInput,
  type Provider,
} from "./types";

export interface OpenAICompatibleOptions {
  apiKey: string;
  model: string;
  /** e.g. https://api.openai.com/v1, https://openrouter.ai/api/v1, https://RES.openai.azure.com/openai/v1 */
  baseUrl: string;
  fetch?: FetchLike;
}

interface ChatCompletion {
  choices?: Array<{
    finish_reason?: string | null;
    message?: { content?: string | null; refusal?: string | null };
  }>;
}

/**
 * Any server that speaks the OpenAI Chat Completions API: OpenAI, Azure
 * OpenAI (v1 endpoint), OpenRouter, vLLM, Ollama, LM Studio, etc. Raw fetch
 * because there is no single SDK across these vendors.
 *
 * The upstream request is built from scratch with a fixed header set.
 */
export function openAICompatibleProvider(opts: OpenAICompatibleOptions): Provider {
  const endpoint = `${opts.baseUrl.replace(/\/+$/, "")}/chat/completions`;
  const host = (() => {
    try {
      return new URL(endpoint).hostname;
    } catch {
      return "";
    }
  })();
  // Azure OpenAI authenticates with an `api-key` header; everyone else uses Bearer.
  const authHeader: Record<string, string> = host.endsWith(".azure.com")
    ? { "api-key": opts.apiKey }
    : { authorization: `Bearer ${opts.apiKey}` };
  const doFetch = opts.fetch ?? fetch;

  return {
    name: "openai-compatible",
    model: opts.model,
    async generate(input: GenerateInput): Promise<string> {
      const signal = AbortSignal.any([input.signal, AbortSignal.timeout(UPSTREAM_TIMEOUT_MS)]);
      let res: Response;
      try {
        res = await doFetch(endpoint, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            accept: "application/json",
            "user-agent": RELAY_USER_AGENT,
            ...authHeader,
          },
          body: JSON.stringify({
            model: opts.model,
            max_tokens: input.maxTokens,
            messages: [
              { role: "system", content: input.system },
              { role: "user", content: input.user },
            ],
            // Non-strict json_schema: strict mode would force every optional
            // field to be required+nullable, which differs from the protocol.
            response_format: {
              type: "json_schema",
              json_schema: { name: input.schemaName, strict: false, schema: input.schema },
            },
          }),
          signal,
          redirect: "error",
        });
      } catch {
        throw new ProviderError("upstream", "openai-compatible request failed");
      }
      if (!res.ok) throw new ProviderError("upstream", `openai-compatible status ${res.status}`);

      let body: ChatCompletion;
      try {
        body = (await res.json()) as ChatCompletion;
      } catch {
        throw new ProviderError("upstream", "openai-compatible returned non-JSON");
      }
      const choice = body.choices?.[0];
      if (!choice?.message) throw new ProviderError("output", "empty");
      if (choice.message.refusal) throw new ProviderError("output", "refusal");
      if (choice.finish_reason === "length") throw new ProviderError("output", "truncated");
      const text = (choice.message.content ?? "").trim();
      if (!text) throw new ProviderError("output", "empty");
      // Some servers wrap JSON in a markdown fence despite response_format.
      return text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
    },
  };
}
