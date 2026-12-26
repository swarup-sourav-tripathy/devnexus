import type { ReactNode } from "react";

import Nav from "@/components/Navbar/Nav";

export default function CommunityLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="min-h-dvh bg-background">
      <Nav />

      <main className="min-w-0">
        {children}
      </main>
    </div>
  );
}
