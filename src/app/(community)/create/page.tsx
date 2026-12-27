import type { Metadata } from "next";

import {
  getCommunityViewer,
} from "@/app/server/auth/community-viewer";

import CreateContent from "@/components/Composer/CreateContent";

export const metadata: Metadata = {
  title: "Create Content | DevNexus",
};

export default async function CreatePage() {
  const viewer = await getCommunityViewer();

  return (
    <CreateContent
      viewer={{
        id: viewer.id,
        username: viewer.username,
        displayName: viewer.displayName,
        avatarUrl: viewer.avatarUrl,
      }}
    />
  );
}
