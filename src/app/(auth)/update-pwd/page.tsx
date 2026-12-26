import Link from "next/link";

import { createClient } from "@/utils/supabase/server";

import UpdatePwd from "@/components/(auth)/Update_pwd";

import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";

import { Button } from "@/components/ui/button";

export default async function UpdatePasswordPage() {
  const supabase = await createClient();

  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user?.email_confirmed_at) {
    return (
      <Card className="w-full max-w-md shadow-sm">
        <CardHeader>
          <CardTitle>
            Invalid or expired session
          </CardTitle>

          <CardDescription>
            Please request a new password recovery link.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <Button asChild className="w-full">
            <Link href="/forget-pwd">
              Request reset link
            </Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return <UpdatePwd />;
}
