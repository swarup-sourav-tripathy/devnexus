import { redirect } from "next/navigation";

import Auth from "@/components/(auth)/Auth";
import { createClient } from "@/utils/supabase/server";

interface SignInPageProps {
  searchParams: Promise<{
    error?: string;
  }>;
}

export default async function SignIn({
  searchParams,
}: SignInPageProps) {
  const params = await searchParams;

  const supabase = await createClient();

  const { data, error } = await supabase.auth.getUser();

  if (!error && data.user?.email_confirmed_at) {
    redirect("/home");
  }

  const oauthError =
    params.error === "github-oauth"
      ? "GitHub sign-in could not be completed. Please try again."
      : undefined;

  return (
    <Auth
      authType="sign-in"
      oauthError={oauthError}
    />
  );
}
