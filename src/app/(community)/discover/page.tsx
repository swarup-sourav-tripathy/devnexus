import type { Metadata } from "next";

import {
  getCommunityViewer,
} from "@/app/server/auth/community-viewer";

import CommunityFeed from
  "@/components/Feed/CommunityFeed";

export const metadata: Metadata = {
  title: "Discover | DevNexus",
};

export default async function DiscoverPage() {
  await getCommunityViewer();

  return (
    <CommunityFeed feedScope="discover" />
  );
}
