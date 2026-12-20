import {
  type NextRequest,
  NextResponse,
  type NextFetchEvent,
} from "next/server";
import { updateSession } from "@/utils/supabase/middleware";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

const ratelimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.fixedWindow(50, "10s"),
  ephemeralCache: new Map(),
  prefix: "@upstash/ratelimit",
  analytics: true,
});

export async function proxy(
  request: NextRequest,
  context: NextFetchEvent,
): Promise<Response | undefined> {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip") ??
    "127.0.0.1";
  const { success, pending, limit, remaining } = await ratelimit.limit(ip);
  context.waitUntil(pending);
  const sessionResponse = await updateSession(request);

  const res = success
    ? sessionResponse
    : NextResponse.redirect(new URL("/error", request.url));

  // Keep any refreshed Supabase session cookies when rate limiting redirects.
  if (!success) {
    sessionResponse.cookies.getAll().forEach((cookie) => {
      res.cookies.set(cookie);
    });
  }

  res.headers.set("X-RateLimit-Success", success.toString());
  res.headers.set("X-RateLimit-Limit", limit.toString());
  res.headers.set("X-RateLimit-Remaining", remaining.toString());

  return res;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
