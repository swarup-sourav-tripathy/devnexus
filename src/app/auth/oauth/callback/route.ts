import {
  NextResponse,
  type NextRequest,
} from "next/server";

import { createClient } from "@/utils/supabase/server";

import { ensureProfile } from "@/app/server/auth/profile";

export const runtime = "nodejs";

function redirectTo(
  request: NextRequest,
  path: string,
) {
  const response = NextResponse.redirect(
    new URL(path, request.url),
  );

  response.headers.set(
    "Cache-Control",
    "no-store",
  );

  return response;
}

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get(
    "code",
  );

  const oauthError = request.nextUrl.searchParams.get(
    "error",
  );

  const failurePath = "/signin?error=github-oauth";

  if (oauthError || !code) {
    return redirectTo(request, failurePath);
  }

  try {
    const supabase = await createClient();

    const { data, error } =
      await supabase.auth.exchangeCodeForSession(
        code,
      );

    if (error || !data.session || !data.user) {
      return redirectTo(request, failurePath);
    }

    if (!data.user.email_confirmed_at) {
      await supabase.auth.signOut({
        scope: "local",
      });

      return redirectTo(request, failurePath);
    }

    try {
      await ensureProfile(data.user);
    } catch {
      await supabase.auth.signOut({
        scope: "local",
      });

      throw new Error("Profile initialization failed");
    }

    return redirectTo(request, "/home");
  } catch (error) {
    console.error(
      "GitHub OAuth callback failed:",
      error instanceof Error
        ? error.name
        : "Unknown error",
    );

    return redirectTo(request, failurePath);
  }
}
