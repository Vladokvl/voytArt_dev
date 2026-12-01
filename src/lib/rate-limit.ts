import "server-only";

/**
 * In-memory sliding-window rate limiter with per-bucket window isolation
 * and size protection against memory leaks.
 * Достатньо для одного інстансу сервера; для горизонтального масштабування
 * замінити на Upstash Ratelimit / Redis.
 */
type Bucket = {
  timestamps: number[];
  windowMs: number;
};

const buckets = new Map<string, Bucket>();
const MAX_BUCKETS = 10_000;
const CLEANUP_INTERVAL_MS = 60_000;
let lastCleanup = Date.now();

function cleanup() {
  const now = Date.now();
  if (now - lastCleanup < CLEANUP_INTERVAL_MS) return;
  lastCleanup = now;

  for (const [key, bucket] of buckets) {
    bucket.timestamps = bucket.timestamps.filter((t) => now - t < bucket.windowMs);
    if (bucket.timestamps.length === 0) {
      buckets.delete(key);
    }
  }

  // Safety net: if still over capacity, evict oldest entries
  if (buckets.size > MAX_BUCKETS) {
    const toDelete = buckets.size - MAX_BUCKETS;
    let count = 0;
    for (const key of buckets.keys()) {
      buckets.delete(key);
      count++;
      if (count >= toDelete) break;
    }
  }
}

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
};

export function rateLimit(
  key: string,
  { limit, windowMs }: { limit: number; windowMs: number },
): RateLimitResult {
  cleanup();

  const now = Date.now();
  let bucket = buckets.get(key);
  if (!bucket) {
    if (buckets.size >= MAX_BUCKETS) {
      const firstKey = buckets.keys().next().value;
      if (firstKey) buckets.delete(firstKey);
    }
    bucket = { timestamps: [], windowMs };
  } else {
    bucket.windowMs = Math.max(bucket.windowMs, windowMs);
  }

  bucket.timestamps = bucket.timestamps.filter((t) => now - t < bucket.windowMs);

  if (bucket.timestamps.length >= limit) {
    const oldest = bucket.timestamps[0] ?? now;
    buckets.set(key, bucket);
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.ceil((oldest + bucket.windowMs - now) / 1000),
    };
  }

  bucket.timestamps.push(now);
  buckets.set(key, bucket);
  return { allowed: true, remaining: limit - bucket.timestamps.length, retryAfterSeconds: 0 };
}

/** Витягує IP-адресу з headers запиту (для route handlers та Server Actions). */
export function getClientIp(headers: { get(name: string): string | null }): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return headers.get("x-real-ip")?.trim() ?? "unknown";
}

