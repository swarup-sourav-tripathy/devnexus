import type { Metadata } from "next";

import {
  getCommunityViewer,
} from "@/app/server/auth/community-viewer";

import BookmarksPage from
  "@/components/Bookmarks/BookmarksPage";

export const metadata: Metadata = {
  title: "Bookmarks | DevNexus",
};

export default async function SavedContentPage() {
  await getCommunityViewer();

  return <BookmarksPage />;
}
