import type { ReactNode } from "react";

import { Brand } from "@/components/branding/brand";
import { ModeToggle } from "@/components/mode-toggle";

export default function AuthLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b">
        <div
          className="mx-auto flex h-16 max-w-6xl
            items-center justify-between px-6"
        >
          <Brand />
          <ModeToggle />
        </div>
      </header>

      <main
        className="flex flex-1 items-center
          justify-center px-4 py-10"
      >
        {children}
      </main>
    </div>
  );
}
