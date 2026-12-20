import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/utils/supabase/server";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");

  if (!code) {
    return NextResponse.redirect(
      new URL("/error", request.url)
    );
  }

  const supabase = await createClient();

  const { data, error } =
    await supabase.auth.exchangeCodeForSession(code);

  if (
    error ||
    !data.session ||
    !data.user?.email_confirmed_at
  ) {
    return NextResponse.redirect(
      new URL("/error", request.url)
    );
  }

  return NextResponse.redirect(
    new URL("/update-pwd", request.url)
  );
}