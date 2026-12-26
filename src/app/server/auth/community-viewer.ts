import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";

import { db } from "@/db";
import { profiles } from "@/db/schema";
import { createClient } from "@/utils/supabase/server";

export interface CommunityViewer {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  email: string;
}

export const getCommunityViewer = cache(async (): Promise<CommunityViewer> => {
  const supabase = await createClient();

  const authStart = performance.now();

  const { data, error } = await supabase.auth.getUser();

  console.log(
    "[VIEWER] Auth completed:",
    Math.round(performance.now() - authStart),
    "ms",
  );

  if (error || !data.user?.email_confirmed_at) {
    redirect("/signin");
  }

  const dbStart = performance.now();

  const [profile] = await db
    .select({
      id: profiles.id,
      username: profiles.username,
      displayName: profiles.displayName,
      avatarUrl: profiles.avatarUrl,
    })
    .from(profiles)
    .where(eq(profiles.id, data.user.id))
    .limit(1);

  console.log(
    "[VIEWER] Profile query completed:",
    Math.round(performance.now() - dbStart),
    "ms",
  );

  if (!profile) {
    redirect("/error");
  }

  return {
    ...profile,
    email: data.user.email ?? "",
  };
});
