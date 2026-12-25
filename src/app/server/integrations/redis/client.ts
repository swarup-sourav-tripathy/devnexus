import "server-only";

import { Redis } from "@upstash/redis";

let redis: Redis | undefined;

export function getRedisClient(): Redis {
  if (redis) return redis;

  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (!url || !token) {
    throw new Error("Redis environment variables are missing");
  }

  redis = new Redis({
    url,
    token,
  });

  return redis;
}
