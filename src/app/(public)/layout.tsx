import type { ReactNode } from "react";
import Link from "next/link";

import { Brand } from "@/components/branding/brand";
import { ModeToggle } from "@/components/mode-toggle";
import { Button } from "@/components/ui/button";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div
      data-devnexus-landing
      className="flex min-h-dvh flex-col bg-background"
    >
      <a href="#main-content" className="sr-only z-[60] rounded-md bg-background px-4 py-3 focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:ring-2 focus:ring-ring">
        Skip to content
      </a>

      <header className="sticky top-0 z-40 border-b border-border/80 bg-background/95 supports-[backdrop-filter]:bg-background/85 supports-[backdrop-filter]:backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:h-[72px] sm:gap-5 sm:px-6 lg:px-8">
          <Brand className="shrink-0 [&>span]:text-lg sm:[&>span]:text-xl" />

          <nav aria-label="Landing page" className="hidden items-center gap-7 md:flex">
            <a href="#community" className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
              Community
            </a>
            <a href="#roadmap" className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
              Roadmap
            </a>
          </nav>

          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <ModeToggle />
            <Button asChild variant="ghost" className="px-2 sm:px-4">
              <Link href="/signin">Sign in</Link>
            </Button>
            <Button asChild className="hidden rounded-lg sm:inline-flex">
              <Link href="/signup">Get started</Link>
            </Button>
          </div>
        </div>
      </header>

      <main id="main-content" className="flex-1">
        {children}
      </main>

      <footer className="border-t">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
          <div>
            <Brand />
            <p className="mt-2 text-sm text-muted-foreground">
              Built for developers, by a developer.
            </p>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-muted-foreground">
            <a href="#community" className="hover:text-foreground">Community</a>
            <a href="#roadmap" className="hover:text-foreground">Roadmap</a>
            <Link href="/signin" className="hover:text-foreground">Sign in</Link>
            <Link href="/signup" className="hover:text-foreground">Get started</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
