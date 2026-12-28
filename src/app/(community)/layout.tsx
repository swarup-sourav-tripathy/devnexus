import type { ReactNode } from "react";

import Nav from "@/components/Navbar/Nav";
import CommunitySidebar from
  "@/components/Sidebar/CommunitySidebar";

export default function CommunityLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <Nav />

      <div
        className="
          mx-auto flex w-full max-w-screen-2xl
          flex-1 items-start
        "
      >
        <CommunitySidebar />

        <main className="min-w-0 flex-1 self-stretch">
          {children}
        </main>
      </div>
    </div>
  );
}
