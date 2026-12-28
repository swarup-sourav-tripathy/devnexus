import type { Metadata } from "next";

import { notFound } from "next/navigation";

import {
  getCommunityViewer,
} from "@/app/server/auth/community-viewer";

import {
  profileParamsSchema,
} from "@/validation/user.validation";

import ProfileConnections from
  "@/components/Profile/ProfileConnections";

export const metadata: Metadata = {
  title: "Following | DevNexus",
};

export default async function FollowingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await getCommunityViewer();

  const result = profileParamsSchema.safeParse(
    await params,
  );

  if (!result.success) {
    notFound();
  }

  return (
    <ProfileConnections
      profileId={result.data.id}
      kind="following"
    />
  );
}
