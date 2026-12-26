import "server-only";

import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { headers } from "next/headers";

import {
  checkRateLimit,
  type RateLimitResult,
} from "@/app/server/integrations/redis/ratelimit";

type EmailAuthPolicy =
  | "signup"
  | "login"
  | "verifyOtp"
  | "resendOtp"
  | "resetPassword";

function hashIdentifier(value: string): string {
  const secret = process.env.AUTH_RATE_LIMIT_SECRET;

  if (!secret) {
    throw new Error("AUTH_RATE_LIMIT_SECRET is missing");
  }

  return createHmac("sha256", secret)
    .update(value)
    .digest("hex");
}

async function getClientIp(): Promise<string> {
  // Local development requests share a local rate-limit bucket.
  if (process.env.NODE_ENV === "development") {
    return "127.0.0.1";
  }

  const requestHeaders = await headers();

  const trustedHeader =
    process.env.AUTH_RATE_LIMIT_TRUSTED_IP_HEADER;

  if (!trustedHeader) {
    throw new Error("Trusted IP header is not configured");
  }

  const ip = requestHeaders
    .get(trustedHeader)
    ?.trim();

  if (!ip || !isIP(ip)) {
    throw new Error("Unable to identify client IP");
  }

  return ip;
}

function unavailable() {
  return {
    success: false as const,
    code: "RATE_LIMIT_UNAVAILABLE",
    message:
      "Authentication is temporarily unavailable. Please try again.",
    retryAfter: 5,
  };
}

function getFailure(result: RateLimitResult) {
  if (result.status === "allowed") {
    return null;
  }

  if (result.status === "unavailable") {
    return unavailable();
  }

  return {
    success: false as const,
    code: "RATE_LIMITED",
    message: "Too many requests. Please try again later.",
    retryAfter: result.retryAfter,
  };
}

export async function limitEmailAuth(
  policy: EmailAuthPolicy,
  email: string,
) {
  try {
    const ip = await getClientIp();

    const ipResult = await checkRateLimit(
      policy,
      `ip:${hashIdentifier(ip)}`,
    );

    const ipFailure = getFailure(ipResult);

    if (ipFailure) {
      return ipFailure;
    }

    // Avoid allowing an attacker to easily lock another
    // user's account through a global email-based login limit.
    if (policy === "login") {
      return null;
    }

    const normalizedEmail = email.trim().toLowerCase();

    const emailResult = await checkRateLimit(
      policy,
      `email:${hashIdentifier(normalizedEmail)}`,
    );

    return getFailure(emailResult);
  } catch {
    return unavailable();
  }
}

export async function limitPasswordUpdate(userId: string) {
  const result = await checkRateLimit(
    "updatePassword",
    `user:${userId}`,
  );

  return getFailure(result);
}

export async function limitGithubOAuth() {
  try {
    const ip = await getClientIp();

    const result = await checkRateLimit(
      "login",
      `oauth:github:ip:${hashIdentifier(ip)}`,
    );

    return getFailure(result);
  } catch {
    return unavailable();
  }
}
