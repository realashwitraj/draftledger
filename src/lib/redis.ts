import { Redis } from "@upstash/redis";

export function hasUpstashRedis(): boolean {
  return Boolean(
    (process.env.UPSTASH_REDIS_REST_URL?.trim() &&
      process.env.UPSTASH_REDIS_REST_TOKEN?.trim()) ||
      (process.env.KV_REST_API_URL?.trim() &&
        process.env.KV_REST_API_TOKEN?.trim())
  );
}

const g = globalThis as typeof globalThis & {
  __draftledgerRedisClient?: Redis;
};

/**
 * Lazy singleton @upstash/redis client.
 * Uses UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN (with KV_REST_API_* fallback).
 */
export function getRedis(): Redis {
  if (!hasUpstashRedis()) {
    throw new Error(
      "Upstash Redis is not configured. Add UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN to .env."
    );
  }
  if (!g.__draftledgerRedisClient) {
    g.__draftledgerRedisClient = Redis.fromEnv({
      cache: "no-store",
    });
  }
  return g.__draftledgerRedisClient;
}

export const redis = hasUpstashRedis() ? getRedis() : null;
