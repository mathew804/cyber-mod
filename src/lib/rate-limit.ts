import 'server-only';

interface Bucket {
  count: number;
  resetAt: number;
}

type RateGlobal = typeof globalThis & {
  __cybermodRateBuckets?: Map<string, Bucket>;
};

const rateGlobal = globalThis as RateGlobal;

function buckets(): Map<string, Bucket> {
  if (!rateGlobal.__cybermodRateBuckets) {
    rateGlobal.__cybermodRateBuckets = new Map();
  }
  return rateGlobal.__cybermodRateBuckets;
}

export interface RateResult {
  ok: boolean;
  limit: number;
  remaining: number;
  retryAfterSeconds: number;
}

/**
 * Fixed-window, in-memory rate limiter.
 * Good for a single Node process. For multi-instance production, put a shared
 * limiter (for example Redis or your platform's firewall) in front as well.
 */
export function rateLimit(key: string, limit: number, windowMs: number): RateResult {
  const store = buckets();
  const now = Date.now();

  if (store.size > 5000) {
    for (const [k, bucket] of store) {
      if (bucket.resetAt <= now) store.delete(k);
    }
  }

  const existing = store.get(key);
  if (!existing || existing.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, limit, remaining: limit - 1, retryAfterSeconds: Math.ceil(windowMs / 1000) };
  }

  existing.count += 1;
  const remaining = Math.max(0, limit - existing.count);
  const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
  return { ok: existing.count <= limit, limit, remaining, retryAfterSeconds };
}

export function clientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim().slice(0, 64) || 'unknown';
  return request.headers.get('x-real-ip')?.trim().slice(0, 64) || 'unknown';
}

export function envLimit(name: string, fallback: number): number {
  const value = Number(process.env[name]);
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : fallback;
}
