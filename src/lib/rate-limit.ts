import crypto from "node:crypto";

export const RATE_LIMIT_BUCKETS = {
  // Minimal per-topic message limits: 5s cooldown + max 3 messages per minute per topic
  opinionCooldown: { limit: 1, windowMs: 5_000 },
  opinionPerTopicMinute: { limit: 3, windowMs: 60_000 },
  // Public topic creation limits: 30s cooldown + max 5 new discussions per hour per IP
  topicCooldown: { limit: 1, windowMs: 30_000 },
  topicPerHour: { limit: 5, windowMs: 60 * 60_000 },
  reaction: { limit: 30, windowMs: 60_000 },
  report: { limit: 5, windowMs: 10 * 60_000 },
  adminLogin: { limit: 5, windowMs: 15 * 60_000 },
} as const;

export type RateLimitBucketName = keyof typeof RATE_LIMIT_BUCKETS;

const MAX_RATE_LIMIT_WINDOW_MS = Math.max(
  ...Object.values(RATE_LIMIT_BUCKETS).map((bucket) => bucket.windowMs)
);

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

const MAX_STORE_ENTRIES = 5_000;
const FALLBACK_SALT = crypto.randomBytes(16).toString("hex");
const bucketStore = new Map<string, number[]>();

function getRateLimitSalt(): string {
  const envSalt = process.env.RATE_LIMIT_SALT;
  if (envSalt && !envSalt.startsWith("replace-with-")) {
    return envSalt;
  }
  const sessionSecret = process.env.ADMIN_SESSION_SECRET;
  if (sessionSecret && !sessionSecret.startsWith("replace-with-")) {
    return sessionSecret;
  }
  return FALLBACK_SALT;
}

function extractClientIp(headerStore: Headers): string {
  const forwarded = headerStore.get("x-forwarded-for");
  if (forwarded) {
    const firstHop = forwarded.split(",")[0]?.trim();
    if (firstHop) return firstHop;
  }
  const realIp = headerStore.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "anonymous-local";
}

/**
 * Computes a keyed one-way HMAC digest of the caller's IP so raw IPs are never stored.
 */
export function getClientIpHash(headerStore: Headers): string {
  const rawIp = extractClientIp(headerStore);
  return crypto
    .createHmac("sha256", getRateLimitSalt())
    .update(rawIp, "utf8")
    .digest("hex")
    .slice(0, 32);
}

/**
 * Scopes rate-limiting keys to a specific topic so posting in one thread
 * does not throttle participation in another.
 */
export function getTopicRateLimitKey(ipHash: string, topicId: string): string {
  return `${ipHash}:${topicId}`;
}

function pruneStoreIfNeeded(now: number, maxWindowMs: number): void {
  if (bucketStore.size < MAX_STORE_ENTRIES) return;

  for (const [key, timestamps] of bucketStore.entries()) {
    const active = timestamps.filter((ts) => now - ts < maxWindowMs);
    if (active.length === 0) {
      bucketStore.delete(key);
    } else {
      bucketStore.set(key, active);
    }
  }
}

/**
 * Evaluates a sliding-window rate limit for a specific bucket and caller key.
 */
export function checkRateLimit(
  bucketName: RateLimitBucketName,
  clientKey: string
): RateLimitResult {
  const { limit, windowMs } = RATE_LIMIT_BUCKETS[bucketName];
  const now = Date.now();
  pruneStoreIfNeeded(now, MAX_RATE_LIMIT_WINDOW_MS);

  const storeKey = `${bucketName}:${clientKey}`;
  const recent = (bucketStore.get(storeKey) ?? []).filter(
    (ts) => now - ts < windowMs
  );

  if (recent.length >= limit) {
    const oldest = recent[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + windowMs - now) / 1000)
    );
    bucketStore.set(storeKey, recent);
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  recent.push(now);
  bucketStore.set(storeKey, recent);

  return {
    allowed: true,
    remaining: Math.max(0, limit - recent.length),
    retryAfterSeconds: 0,
  };
}
