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
    <section className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight">
          My content
        </h1>

        <Button asChild className="gap-2">
          <Link href="/create">
            <Plus className="h-4 w-4" />

            Create content
          </Link>
        </Button>
      </div>

      <ProfileContent
        key={profile.id}
        profile={profile}
      />
    </section>
  );
}
