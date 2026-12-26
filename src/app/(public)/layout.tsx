import type { ReactNode } from "react";
import Link from "next/link";

import { Brand } from "@/components/branding/brand";
import { ModeToggle } from "@/components/mode-toggle";
import { Button } from "@/components/ui/button";

export default function PublicLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b bg-background">
        <div
          className="mx-auto flex h-16 max-w-6xl
            items-center justify-between px-4 sm:px-6"
        >
          <Brand />

          <nav className="flex items-center gap-2 sm:gap-3">
            <ModeToggle />

            <Button
              variant="ghost"
              asChild
            >
              <Link href="/signin">
                Sign in
              </Link>
            </Button>

            <Button
              asChild
              className="hidden sm:inline-flex"
            >
              <Link href="/signup">
                Get started
              </Link>
            </Button>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {children}
      </main>

      <footer className="border-t">
        <div
          className="mx-auto flex max-w-6xl flex-wrap
            items-center justify-between gap-4 px-6 py-6"
        >
          <Brand />

          <p className="text-sm text-muted-foreground">
            Built for developers, by a developer.
          </p>
        </div>
      </footer>
    </div>
  );
}
