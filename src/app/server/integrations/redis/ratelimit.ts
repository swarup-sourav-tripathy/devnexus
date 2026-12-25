import "server-only";

import { Ratelimit } from "@upstash/ratelimit";

import { getRedisClient } from "./client";

import {
  RATE_LIMIT_POLICIES,
  type RateLimitPolicy,
} from "./ratelimit.config";

const limiters = new Map<RateLimitPolicy, Ratelimit>();

export type RateLimitResult =
  | {
      status: "allowed";
      limit: number;
      remaining: number;
      reset: number;
    }
  | {
      status: "limited";
      limit: number;
      remaining: number;
      reset: number;
      retryAfter: number;
    }
  | {
      status: "unavailable";
    };

function getRateLimiter(policy: RateLimitPolicy): Ratelimit {
  const existing = limiters.get(policy);
  if (existing) return existing;

  const config = RATE_LIMIT_POLICIES[policy];
  const namespace =
    process.env.RATE_LIMIT_NAMESPACE ??
    process.env.NODE_ENV ??
    "development";

  const limiter = new Ratelimit({
    redis: getRedisClient(),
    limiter: Ratelimit.slidingWindow(
      config.limit,
      config.window,
    ),
    prefix: `devnexus:ratelimit:${namespace}:${policy}`,
    ephemeralCache: new Map(),
    analytics: false,
    timeout: 2000,
  });

  limiters.set(policy, limiter);
  return limiter;
}

export async function checkRateLimit(
  policy: RateLimitPolicy,
  identifier: string,
): Promise<RateLimitResult> {
  try {
    if (!identifier.trim()) {
      return { status: "unavailable" };
    }

    const limiter = getRateLimiter(policy);
    const result = await limiter.limit(identifier);

    void result.pending.catch(() => {
      console.warn("[RATE_LIMIT] Background operation failed");
    });

    if (result.reason === "timeout") {
      return { status: "unavailable" };
    }

    if (!result.success) {
      return {
        status: "limited",
        limit: result.limit,
        remaining: Math.max(0, result.remaining),
        reset: result.reset,
        retryAfter: Math.max(
          1,
          Math.ceil((result.reset - Date.now()) / 1000),
        ),
      };
    }

    return {
      status: "allowed",
      limit: result.limit,
      remaining: result.remaining,
      reset: result.reset,
    };
  } catch {
    console.error(
      `[RATE_LIMIT] Service unavailable for policy: ${policy}`,
    );
    return { status: "unavailable" };
  }
}
