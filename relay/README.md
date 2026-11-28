# SignpostCare relay

A tiny, stateless relay that lets your clinic turn on SignpostCare's optional AI features with
**your own** AI provider key.

SignpostCare works fully without it. The bot's questions, red-flag checks, specialty and urgency
are all deterministic and run in the person's browser. The relay only adds three optional
enhancements:

| Task                  | What it does                                                         | Who reads it |
| --------------------- | -------------------------------------------------------------------- | ------------ |
| `localize-question`   | Translates or plain-language-rewrites one question (option ids kept) | The person   |
| `explain-outcome`     | A friendlier explanation of the navigation result + questions to ask | The person   |
| `clinician-narrative` | A short history-style summary of the structured answers              | Your staff   |

If the relay is missing, slow, disabled or returns anything unusable, the bot quietly keeps its
deterministic text.

## Why a relay

- **Your key stays secret.** A provider key in a web page can be copied by anyone. The relay keeps
  it server-side as an encrypted secret.
- **The person's IP is hidden from the AI provider.** The provider only ever sees the relay. The
  relay builds every upstream request from scratch: no `X-Forwarded-For`, no cookies, no browser
  `User-Agent` (it sends `signpostcare-relay`), no `Origin` or `Referer`.
- **No logs.** The relay writes nothing: no request logs, no bodies, no IPs, no console output.
  Responses are `Cache-Control: no-store`.
- **Not an open proxy.** The browser can only pick one of three typed tasks and send structured,
  de-identified data (option labels, pack titles, banded demographics). The relay owns the
  prompts. Unknown fields are rejected, so a caller cannot inject its own instructions.
- **Only your sites.** Requests must come from an origin on your exact-match allowlist.

What the relay receives contains no free text and no identifiers: SignpostCare has no text boxes,
and age, height and weight are converted to bands (for example `30-44`, BMI `25-29.9`) in the
browser before anything is sent.

## Deploy

You need: a provider API key (Anthropic by default) and the exact origins of the pages where the
bot is embedded, such as `https://www.example-clinic.org`.

### Cloudflare Workers (recommended)

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/drmedhealth/signpostcare/tree/main/relay)

Or from a clone of the repository:

```bash
cd relay
npm install
# edit wrangler.toml: set ALLOWED_ORIGINS (and PROVIDER/MODEL if needed)
npx wrangler secret put API_KEY
npx wrangler deploy
```

Wrangler prints your relay URL, for example `https://signpostcare-relay.<you>.workers.dev`.
Check it with `curl https://signpostcare-relay.<you>.workers.dev/v1/health`.

The `relay/` folder is self-contained: `src/shared/` is a synced copy of the portal's protocol
(`npm run sync` regenerates it, and a test fails if it drifts), so the Deploy button and Docker
builds work from this folder alone.

### Render

1. In Render, choose **New > Blueprint**, select your fork of the repository and set the
   Blueprint path to `relay/render.yaml`.
2. Enter `API_KEY` and `ALLOWED_ORIGINS` when prompted (they are `sync: false` secrets).
3. Your relay URL is the service URL, such as `https://signpostcare-relay.onrender.com`.

Free Render instances sleep when idle, so the first AI call after a pause may time out (the bot
just keeps its deterministic text).

### Docker (any host)

Build from the repository root:

```bash
docker build -t signpostcare-relay relay
docker run -p 8787:8787 \
  -e API_KEY=... \
  -e ALLOWED_ORIGINS=https://www.example-clinic.org \
  -e TRUST_PROXY=true \
  signpostcare-relay
```

Put it behind HTTPS (the bot refuses plain-http relays except `localhost`). Configure your reverse
proxy not to keep access logs for this service.

## Configuration

| Variable                  | Required | Default            | Meaning                                                                                                  |
| ------------------------- | -------- | ------------------ | -------------------------------------------------------------------------------------------------------- |
| `API_KEY`                 | yes      |                    | Your provider key. Secret. Never put it in `wrangler.toml` or the repository.                            |
| `ALLOWED_ORIGINS`         | yes      | (nobody)           | Comma-separated exact origins, e.g. `https://www.example-clinic.org,https://example-clinic.org`. No `*`. |
| `PROVIDER`                | no       | `anthropic`        | `anthropic` or `openai-compatible`.                                                                      |
| `MODEL`                   | no\*     | `claude-haiku-5-5` | Model id. \*Required for `openai-compatible`.                                                            |
| `OPENAI_BASE_URL`         | no\*     |                    | \*Required for `openai-compatible`, e.g. `https://api.openai.com/v1`.                                    |
| `MAX_REQUESTS_PER_MINUTE` | no       | `20`               | Per-client limit.                                                                                        |
| `DISABLED`                | no       | `false`            | Kill switch. `true` makes every task return `503 disabled`; the bot falls back to deterministic text.    |
| `ANTHROPIC_EFFORT`        | no       | `low`              | Anthropic `output_config.effort` (`low`, `medium`, `high`, or `none` to omit for older models).          |
| `RATE_LIMITER`            | no       |                    | Cloudflare Rate Limiting binding (see `wrangler.toml`).                                                  |
| `PORT`                    | no       | `8787`             | Node/Docker only.                                                                                        |
| `TRUST_PROXY`             | no       | `false`            | Node/Docker only. Use the first `X-Forwarded-For` hop for the hashed rate-limit key when behind a proxy. |

If `API_KEY` is missing (or `MODEL`/`OPENAI_BASE_URL` for `openai-compatible`), the relay behaves
as disabled.

## Connect the bot

Paste the relay URL (no path), such as `https://signpostcare-relay.example.workers.dev`, into the
relay field in the Studio. It ends up as the bot's `relayUrl` setting in your embed snippet; see
the widget documentation for the exact attribute. Leave it empty to run without AI.

The browser calls `POST <relay>/v1/task` without cookies or referrer. Make sure the page's origin
is in `ALLOWED_ORIGINS`.

## API

- `GET /v1/health` → `{ ok, protocol, provider, model, tasks }`. Never includes the key.
- `POST /v1/task` with a JSON body matching `RelayRequestSchema` in
  [`src/core/ai/protocol.ts`](../src/core/ai/protocol.ts). Returns the task's response JSON, or
  `{ error, message }` with one of: `bad_request` (400/413/415), `forbidden_origin` (403),
  `rate_limited` (429), `upstream_error` (502), `invalid_output` (502), `disabled` (503).
- `OPTIONS` preflight for allowed origins only. Everything else is 404.

Error messages are generic and never echo the request.

## Providers

- **`anthropic`** (default): Claude via the official SDK and the Messages API, with structured
  output (`output_config.format` JSON schema) so the reply has the task's exact shape. Default
  model `claude-haiku-5-5`, a fast, low-cost model that suits these short rewrites.
- **`openai-compatible`**: any Chat Completions API. Set `OPENAI_BASE_URL` and `MODEL`.
  - OpenAI: `https://api.openai.com/v1`
  - Azure OpenAI: `https://<resource>.openai.azure.com/openai/v1` (`MODEL` = your deployment
    name; the relay sends the key as `api-key` for `*.azure.com` hosts)
  - OpenRouter: `https://openrouter.ai/api/v1`
  - Self-hosted (vLLM, Ollama, LM Studio): your server's `/v1` URL. The server must support
    `response_format` with `json_schema`.

Even though requests carry no identifiers, US covered entities may prefer a provider plan
offering a BAA as an extra precaution. Check your provider's data-retention settings too (for
example, whether prompts are kept for abuse monitoring).

## Safety rules the relay enforces

- System prompts are fixed per task in [`src/prompts.ts`](src/prompts.ts): care navigation only;
  never name a diagnosis or say "you have"; no treatment, medication or dosing; calm plain
  language at a 6th to 8th grade level; never lower or contradict the urgency.
- `localize-question` must return the same option ids, in the same order and count (the schema
  sent to the model pins the ids; the relay checks again).
- `clinician-narrative` is concise HPI-style English from the structured answers only, with no
  speculation, diagnosis or plan.
- Every reply is validated against the protocol schema. Patient-facing replies also pass a
  post-filter (`UNSAFE_PATTERNS`, `URGENCY_LOWERING_PATTERNS` in `src/prompts.ts`) that rejects
  diagnosis claims ("you probably have…", "consistent with…"), medicine names, doses and
  urgency-lowering phrases ("no rush", "can wait"), unless the clinic's own source text already
  contains them. The filter is an English-centric backstop, not the primary control.
- An invalid reply is retried once, then the relay returns `502 invalid_output` and the bot keeps
  its deterministic text.
- Emergencies are decided by the deterministic red-flag engine in the browser. No relay output can
  change or dismiss them.

## Cost controls

- Short tasks on a small model: max tokens are capped per task (2,000 for localize, 1,500 for the
  others) and Anthropic effort defaults to `low`.
- Per-client rate limit (`MAX_REQUESTS_PER_MINUTE`), plus the optional Cloudflare Rate Limiting
  binding that is shared across all isolates. Without the binding, Workers limits are per isolate
  (best effort).
- At most two model calls per task (one retry on invalid output, none on provider errors beyond
  the SDK's single transient retry).
- Set a monthly spend limit in your provider console, and use `DISABLED=true` as a kill switch.

## Logs and what the platform may still see

The relay code logs nothing. Hosting platforms can still keep their own records:

- **Cloudflare**: `wrangler.toml` disables Workers observability (logs and traces). Do not enable
  Workers Logs, Logpush or Tail Workers for this Worker. Cloudflare still processes requests at
  its edge (including the visitor IP) under its own privacy policy, and may keep aggregate
  analytics.
- **Render / Docker**: the relay prints nothing to stdout. Your platform or reverse proxy may keep
  HTTP access logs; turn them off or shorten retention where you can.

Rate limiting uses `SHA-256(daily salt + IP)`, computed in memory. The salt is derived from your
secret key and the UTC date, so it rotates daily and can't be recomputed without the key. Raw IPs
are never stored by the relay.

## Threat model

| Threat                                       | Mitigation                                                                                                                               |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Key theft from the web page                  | Key exists only as a relay secret; never returned (health omits it).                                                                     |
| Someone uses your relay as a free LLM        | Fixed task prompts, strict schema (extra keys rejected), 16 KB body cap, per-task token caps.                                            |
| Other websites call your relay from browsers | Exact-match `ALLOWED_ORIGINS`, no wildcard, `Vary: Origin`.                                                                              |
| Scripts spoof the `Origin` header            | Possible outside browsers; limited by rate limits, token caps, spend limits and the kill switch.                                         |
| Prompt injection via request data            | Data is sent as JSON in the user turn and labelled as data; rules live in the system prompt; output is schema-checked and post-filtered. |
| Model gives a diagnosis or treatment advice  | System prompt rules, structured output, post-filter, retry, then fallback to deterministic text.                                         |
| Model lowers urgency                         | Prompt rule, urgency-lowering filter; the UI's urgency comes from the deterministic engine anyway.                                       |
| Provider learns who the person is            | No identifiers in the protocol, banded demographics, no client headers or IP forwarded.                                                  |
| Relay operator logs health data              | No logging in code; observability disabled; documented platform settings.                                                                |
| Request flooding / cost spike                | Per-client rate limit, optional shared binding, provider spend limit, `DISABLED` kill switch.                                            |
| Caching of responses by intermediaries       | `Cache-Control: no-store` on every response; the client also uses `cache: "no-store"`.                                                   |

The relay is designed to collect no personal identifiers. Deploying it does not by itself meet
any regulatory obligation; review your own obligations with your privacy and compliance advisers.

## Develop

```bash
cd relay
npm install
npm test            # vitest, upstream fetch mocked
npx tsc --noEmit    # strict typecheck
npm run dev         # wrangler dev on http://localhost:8787 (put secrets in .dev.vars)
npm run build:node && npm start   # Node adapter
```
