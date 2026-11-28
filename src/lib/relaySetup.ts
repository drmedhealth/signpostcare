/**
 * Copy-paste deploy instructions for the clinic's own AI relay (see
 * relay/README.md, relay/wrangler.toml, relay/render.yaml, relay/Dockerfile).
 * The portal never asks for an API key: the key is only ever typed into the
 * clinic's own terminal or hosting dashboard, as a secret.
 */
import { REPO_URL } from "./site";

export type RelayProvider = "anthropic" | "openai" | "other";

export const RELAY_PROVIDERS: Record<
  RelayProvider,
  { label: string; provider: string; model: string; baseUrl?: string; keyFrom: string }
> = {
  anthropic: {
    label: "Anthropic Claude",
    provider: "anthropic",
    model: "claude-haiku-5-5",
    keyFrom: "console.anthropic.com",
  },
  openai: {
    label: "OpenAI",
    provider: "openai-compatible",
    model: "YOUR_MODEL_ID",
    baseUrl: "https://api.openai.com/v1",
    keyFrom: "platform.openai.com",
  },
  other: {
    label: "Other (OpenAI-compatible)",
    provider: "openai-compatible",
    model: "YOUR_MODEL_ID",
    baseUrl: "https://YOUR_PROVIDER/v1",
    keyFrom: "your provider's console",
  },
};

export const ORIGIN_PLACEHOLDER = "https://www.your-clinic.org";

/**
 * The exact origin(s) for ALLOWED_ORIGINS, from what the clinic typed
 * (comma or space separated). Anything that is not an https origin (or
 * localhost for testing) falls back to the placeholder.
 */
export function allowedOrigins(input: string): string {
  const origins: string[] = [];
  for (const part of input.split(/[\s,]+/)) {
    if (!part) continue;
    try {
      const url = new URL(part.includes("://") ? part : `https://${part}`);
      const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";
      if (url.protocol === "https:" || (url.protocol === "http:" && local)) {
        if (!origins.includes(url.origin)) origins.push(url.origin);
      }
    } catch {
      // Not a URL: ignore this part.
    }
  }
  return origins.length > 0 ? origins.join(",") : ORIGIN_PLACEHOLDER;
}

export interface RelayInstructions {
  clone: string;
  wranglerVars: string;
  cloudflareDeploy: string;
  renderEnv: string;
  docker: string;
}

export function relayInstructions(provider: RelayProvider, origins: string): RelayInstructions {
  const p = RELAY_PROVIDERS[provider];
  const base = p.baseUrl;
  const clone = [`git clone ${REPO_URL}.git`, `cd signpostcare/relay`, `npm install`].join("\n");

  const wranglerVars = [
    `[vars]`,
    `ALLOWED_ORIGINS = "${origins}"`,
    `PROVIDER = "${p.provider}"`,
    `MODEL = "${p.model}"`,
    ...(base ? [`OPENAI_BASE_URL = "${base}"`] : []),
    `MAX_REQUESTS_PER_MINUTE = "20"`,
    `DISABLED = "false"`,
  ].join("\n");

  const cloudflareDeploy = [
    `# Paste your ${p.label} key when asked. It is stored as an encrypted secret.`,
    `npx wrangler secret put API_KEY`,
    `npx wrangler deploy`,
  ].join("\n");

  const renderEnv = [
    `API_KEY          (your ${p.label} key, entered as a secret)`,
    `ALLOWED_ORIGINS  ${origins}`,
    `PROVIDER         ${p.provider}`,
    `MODEL            ${p.model}`,
    ...(base ? [`OPENAI_BASE_URL  ${base}`] : []),
  ].join("\n");

  const docker = [
    `git clone ${REPO_URL}.git`,
    `cd signpostcare`,
    `docker build -t signpostcare-relay relay`,
    ``,
    `# Type your key without it showing on screen or in shell history`,
    `read -rs API_KEY && export API_KEY`,
    ``,
    // One flag per line, joined with shell line continuations.
    [
      `docker run -d --restart unless-stopped -p 8787:8787`,
      `-e API_KEY`,
      `-e ALLOWED_ORIGINS=${origins}`,
      `-e PROVIDER=${p.provider}`,
      `-e MODEL=${p.model}`,
      ...(base ? [`-e OPENAI_BASE_URL=${base}`] : []),
      `-e TRUST_PROXY=true`,
      `signpostcare-relay`,
    ].join(" \\\n  "),
  ].join("\n");

  return { clone, wranglerVars, cloudflareDeploy, renderEnv, docker };
}
