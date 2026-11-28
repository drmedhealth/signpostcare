/**
 * Cloudflare Worker entry. See wrangler.toml: observability is disabled so the
 * platform does not keep request logs for this Worker.
 */
import { handleRequest, type RelayEnv } from "./handler";

const worker = {
  async fetch(request: Request, env: RelayEnv): Promise<Response> {
    // CF-Connecting-IP is used only to derive a salted, hashed rate-limit key
    // in memory. It is never stored, logged, or sent upstream.
    const clientIp = request.headers.get("cf-connecting-ip") ?? undefined;
    return handleRequest(request, env, clientIp ? { clientIp } : {});
  },
};

export default worker;
