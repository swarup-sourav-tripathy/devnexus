import type { Metadata } from "next";

import Link from "next/link";

import { Plus } from "lucide-react";

import {
  getCommunityViewer,
} from "@/app/server/auth/community-viewer";

import {
  findProfileById,
} from "@/app/server/services/profile.sevice";

import ProfileContent from
  "@/components/Profile/ProfileContent";

import ContentAnalytics from
  "@/components/Analytics/ContentAnalytics";

import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "My Content | DevNexus",
};

export default async function MyContentPage() {
  const viewer = await getCommunityViewer();

  const profile = await findProfileById(
    viewer.id,
    viewer.id,
  );

  return (
    <section className="mx-auto w-full max-w-6xl space-y-7 px-4 py-6 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            My content
          </h1>

          <p className="mt-2 text-sm text-muted-foreground">
            Track your contributions and manage
            your published content.
          </p>
        </div>

        <Button asChild className="gap-2">
          <Link href="/create">
            <Plus className="h-4 w-4" />
            Create content
          </Link>
        </Button>
      </header>

      <ContentAnalytics />

      <div className="mx-auto w-full max-w-4xl border-t pt-6">
        <ProfileContent
          key={profile.id}
          profile={profile}
          showCreateAction={false}
        />
      </div>
    </section>
  );
}
