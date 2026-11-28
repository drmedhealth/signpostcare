/**
 * Minimal Node 22+ HTTP adapter (Render, Docker, any VM). No framework, no
 * access logs. Converts node:http to a Web Request and back.
 *
 * Env: the same variables as the Worker (see README), plus
 *   PORT        listen port (default 8787)
 *   TRUST_PROXY "true" when behind a reverse proxy (Render, a load balancer)
 *               so the first X-Forwarded-For hop is used for the hashed
 *               rate-limit key. It is never forwarded upstream.
 */
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { Readable } from "node:stream";
import { handleRequest, MAX_BODY_BYTES, type RelayEnv } from "./handler";

const env: RelayEnv = {
  PROVIDER: process.env.PROVIDER,
  API_KEY: process.env.API_KEY,
  MODEL: process.env.MODEL,
  OPENAI_BASE_URL: process.env.OPENAI_BASE_URL,
  ALLOWED_ORIGINS: process.env.ALLOWED_ORIGINS,
  DISABLED: process.env.DISABLED,
  MAX_REQUESTS_PER_MINUTE: process.env.MAX_REQUESTS_PER_MINUTE,
  ANTHROPIC_EFFORT: process.env.ANTHROPIC_EFFORT,
};
const trustProxy = /^(1|true|yes)$/i.test(process.env.TRUST_PROXY ?? "");

function clientIp(req: IncomingMessage): string | undefined {
  if (trustProxy) {
    const xff = req.headers["x-forwarded-for"];
    const first = (Array.isArray(xff) ? xff[0] : xff)?.split(",")[0]?.trim();
    if (first) return first;
  }
  return req.socket.remoteAddress ?? undefined;
}

function toRequest(req: IncomingMessage, abort: AbortSignal): Request {
  const headers = new Headers();
  for (const [name, value] of Object.entries(req.headers)) {
    if (value === undefined) continue;
    headers.set(name, Array.isArray(value) ? value.join(", ") : value);
  }
  const method = req.method ?? "GET";
  const hasBody = method !== "GET" && method !== "HEAD";
  return new Request(`http://relay.local${req.url ?? "/"}`, {
    method,
    headers,
    signal: abort,
    ...(hasBody
      ? { body: Readable.toWeb(req) as unknown as ReadableStream<Uint8Array>, duplex: "half" }
      : {}),
  } as RequestInit);
}

async function send(res: ServerResponse, response: Response): Promise<void> {
  res.statusCode = response.status;
  response.headers.forEach((value, name) => res.setHeader(name, value));
  const body = response.body ? Buffer.from(await response.arrayBuffer()) : null;
  res.end(body);
}

const server = createServer((req, res) => {
  const abort = new AbortController();
  res.on("close", () => {
    if (!res.writableFinished) abort.abort();
  });
  const declared = Number(req.headers["content-length"] ?? "0");
  if (declared > MAX_BODY_BYTES * 4) {
    // Cheap early reject before streaming; handleRequest enforces the exact limit.
    res.statusCode = 413;
    res.end();
    return;
  }
  const ip = clientIp(req);
  handleRequest(toRequest(req, abort.signal), env, ip ? { clientIp: ip } : {})
    .then((response) => send(res, response))
    .catch(() => {
      // No details: errors may contain request data.
      if (!res.headersSent) res.statusCode = 500;
      res.end();
    });
});

// Keep idle connections short; the relay is request/response only.
server.requestTimeout = 30_000;
server.headersTimeout = 10_000;

const port = Number(process.env.PORT ?? 8787);
server.listen(port);
