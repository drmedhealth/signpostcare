/**
 * Rate limiting without keeping IPs.
 *
 * The client key is SHA-256(daily salt + IP), computed in memory per request.
 * The salt is derived from the relay's secret API key and the UTC date, so it
 * is unguessable, identical across isolates (needed for the Cloudflare
 * binding), and rotates every day: yesterday's keys can't be linked to today's.
 * The raw IP is never stored, logged or sent upstream.
 */
import { type RateLimitBinding } from "./env";

const encoder = new TextEncoder();

async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(input));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function clientKey(ip: string, secret: string, now: number): Promise<string> {
  const day = new Date(now).toISOString().slice(0, 10);
  const salt = await sha256Hex(`signpostcare-relay:${secret}:${day}`);
  return sha256Hex(`${salt}:${ip}`);
}

/**
 * In-memory token bucket per isolate/process. On Cloudflare this is a best
 * effort fallback (isolates are many and short-lived); on a single Node
 * process it is a real limit. Holds only hashed keys and counters, capped in size.
 */
export class TokenBuckets {
  private readonly buckets = new Map<string, { tokens: number; updated: number }>();

  constructor(
    private readonly perMinute: number,
    private readonly maxEntries = 10_000,
  ) {}

  take(key: string, now: number): boolean {
    const refillPerMs = this.perMinute / 60_000;
    let b = this.buckets.get(key);
    if (b) {
      b.tokens = Math.min(this.perMinute, b.tokens + (now - b.updated) * refillPerMs);
      b.updated = now;
      // Re-insert so Map order approximates least-recently-used.
      this.buckets.delete(key);
    } else {
      b = { tokens: this.perMinute, updated: now };
    }
    this.buckets.set(key, b);
    if (this.buckets.size > this.maxEntries) {
      const oldest = this.buckets.keys().next();
      if (!oldest.done) this.buckets.delete(oldest.value);
    }
    if (b.tokens < 1) return false;
    b.tokens -= 1;
    return true;
  }
}

export async function allowRequest(opts: {
  ip: string | undefined;
  secret: string;
  now: number;
  buckets: TokenBuckets;
  binding?: RateLimitBinding;
}): Promise<boolean> {
  // Unknown IP (e.g. local dev) shares one bucket rather than bypassing limits.
  const key = await clientKey(opts.ip ?? "unknown", opts.secret, opts.now);
  if (opts.binding) {
    try {
      const { success } = await opts.binding.limit({ key });
      if (!success) return false;
    } catch {
      // Binding unavailable: fall through to the in-memory bucket.
    }
  }
  return opts.buckets.take(key, opts.now);
}
