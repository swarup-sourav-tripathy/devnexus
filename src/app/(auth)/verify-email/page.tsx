import { redirect } from "next/navigation";

import { createClient } from "@/utils/supabase/server";
import VerifyEmail from "@/components/(auth)/VerifyEmail";

export default async function VerifyEmailPage() {
  const supabase = await createClient();

  const { data, error } = await supabase.auth.getUser();

  if (!error && data.user?.email_confirmed_at) {
    redirect("/home");
  }

  return <VerifyEmail />;
}
