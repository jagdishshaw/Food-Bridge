interface RateLimitBucket {
  timestamps: number[];
}

const globalForRateLimit = globalThis as unknown as {
  __foodbridgeRateLimits?: Map<string, RateLimitBucket>;
};

const store =
  globalForRateLimit.__foodbridgeRateLimits ??
  new Map<string, RateLimitBucket>();

if (!globalForRateLimit.__foodbridgeRateLimits) {
  globalForRateLimit.__foodbridgeRateLimits = store;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number,
  nowMs: number = Date.now()
): RateLimitResult {
  const bucket = store.get(key) ?? { timestamps: [] };
  const cutoff = nowMs - windowMs;
  const recent = bucket.timestamps.filter((ts) => ts > cutoff);

  if (recent.length >= maxRequests) {
    const oldest = recent[0] ?? nowMs;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + windowMs - nowMs) / 1000)
    );
    store.set(key, { timestamps: recent });
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  recent.push(nowMs);
  store.set(key, { timestamps: recent });
  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - recent.length),
    retryAfterSeconds: 0,
  };
}

export function resetRateLimits(): void {
  store.clear();
}
