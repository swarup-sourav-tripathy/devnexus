import type { Metadata } from "next";

import {
  getCommunityViewer,
} from "@/app/server/auth/community-viewer";

import AccountSettings from
  "@/components/Settings/AccountSettings";

export const metadata: Metadata = {
  title: "Settings | DevNexus",
};

export default async function SettingsPage() {
  const viewer = await getCommunityViewer();

  return (
    <AccountSettings viewer={viewer} />
  );
}
