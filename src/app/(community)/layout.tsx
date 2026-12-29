import type { ReactNode } from "react";

import {
  getCommunityViewer,
} from "@/app/server/auth/community-viewer";

import Navbar from "@/components/Navbar/Navbar";

import CommunitySidebar from
  "@/components/Sidebar/CommunitySidebar";

export default async function CommunityLayout({
  children,
}: {
  children: ReactNode;
}) {
  const viewer = await getCommunityViewer();

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <Navbar viewer={viewer} />

      <div
        className="
          mx-auto flex w-full max-w-[1800px]
          flex-1 items-start
        "
      >
        <CommunitySidebar
          viewerId={viewer.id}
        />

        <main
          id="community-main"
          className="min-w-0 flex-1 self-stretch"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
