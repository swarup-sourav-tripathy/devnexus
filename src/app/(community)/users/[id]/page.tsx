import type { Metadata } from "next";

import { notFound } from "next/navigation";

import {
  getCommunityViewer,
} from "@/app/server/auth/community-viewer";

import {
  profileParamsSchema,
} from "@/validation/user.validation";

import ProfileDetail from "@/components/Profile/ProfileDetail";

export const metadata: Metadata = {
  title: "Developer Profile | DevNexus",
};

export default async function UserProfilePage({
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
    <ProfileDetail id={result.data.id} />
  );
}
