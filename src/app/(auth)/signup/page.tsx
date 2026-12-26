import { redirect } from "next/navigation";

import { createClient } from "@/utils/supabase/server";
import Auth from "@/components/(auth)/Auth";

export default async function SignUp() {
  const supabase = await createClient();

  const { data, error } = await supabase.auth.getUser();

  if (!error && data.user?.email_confirmed_at) {
    redirect("/home");
  }

  return <Auth authType="sign-up" />;
}
