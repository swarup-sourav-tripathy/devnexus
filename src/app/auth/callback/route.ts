import {
  NextResponse,
  type NextRequest,
} from "next/server";

import { createClient } from "@/utils/supabase/server";

function invalidRecoveryLink(request: NextRequest) {
  const url = new URL("/forget-pwd", request.url);

  url.searchParams.set("error", "invalid-link");

  const response = NextResponse.redirect(url);

  response.headers.set("Cache-Control", "no-store");

  return response;
}

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");

  if (!code) {
    return invalidRecoveryLink(request);
  }

  const supabase = await createClient();

  const { data, error } =
    await supabase.auth.exchangeCodeForSession(code);

  if (
    error ||
    !data.session ||
    !data.user?.email_confirmed_at
  ) {
    return invalidRecoveryLink(request);
  }

  const response = NextResponse.redirect(
    new URL("/update-pwd", request.url),
  );

  response.headers.set("Cache-Control", "no-store");

  return response;
}
