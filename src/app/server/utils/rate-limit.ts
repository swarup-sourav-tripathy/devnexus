import "server-only";

import {
  ApiError,
  handleApiError,
} from "@/app/server/utils/api-error";

import { checkRateLimit } from
  "@/app/server/integrations/redis/ratelimit";

import type { RateLimitPolicy } from
  "@/app/server/integrations/redis/ratelimit.config";

export async function limitUserRequest(
  userId: string,
  policy: RateLimitPolicy,
): Promise<Response | null> {
  const result = await checkRateLimit(
    policy,
    `user:${userId}`,
  );

  if (result.status === "allowed") {
    return null;
  }

  if (result.status === "unavailable") {
    const response = await handleApiError(
      new ApiError(
        503,
        "Rate limiting service temporarily unavailable",
        "RATE_LIMIT_UNAVAILABLE",
      ),
    );

    response.headers.set("Retry-After", "5");
    response.headers.set("Cache-Control", "no-store");
    return response;
  }

  const response = await handleApiError(
    new ApiError(
      429,
      "Too many requests. Please try again later.",
      "RATE_LIMITED",
    ),
  );

  response.headers.set(
    "Retry-After",
    result.retryAfter.toString(),
  );
  response.headers.set(
    "X-RateLimit-Limit",
    result.limit.toString(),
  );
  response.headers.set(
    "X-RateLimit-Remaining",
    result.remaining.toString(),
  );
  response.headers.set(
    "X-RateLimit-Reset",
    Math.ceil(result.reset / 1000).toString(),
  );
  response.headers.set("Cache-Control", "no-store");

  return response;
}
