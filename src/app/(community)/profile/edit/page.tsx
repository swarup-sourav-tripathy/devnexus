import type { Metadata } from "next";

import {
  getCommunityViewer,
} from "@/app/server/auth/community-viewer";

import {
  findProfileById,
} from "@/app/server/services/profile.sevice";

import EditProfileForm from
  "@/components/Profile/EditProfileForm";

export const metadata: Metadata = {
  title: "Edit Profile | DevNexus",
};

export default async function EditProfilePage() {
  const viewer = await getCommunityViewer();

  const profile = await findProfileById(
    viewer.id,
    viewer.id,
  );

  return (
    <EditProfileForm
      key={profile.id}
      profile={profile}
    />
  );
}
