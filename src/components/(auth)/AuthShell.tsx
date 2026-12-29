import type { ReactNode } from "react";

import {
  ArrowBigUp,
  CheckCircle2,
  MessageSquare,
  Bookmark,
} from "lucide-react";

import { Brand } from "@/components/branding/brand";
import { ModeToggle } from "@/components/mode-toggle";

export default function AuthShell({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="relative z-10 border-b">
        <div
          className="mx-auto flex h-16 w-full
            max-w-[1600px] items-center
            justify-between px-5 sm:px-8"
        >
          <Brand href="/" />

          <ModeToggle />
        </div>
      </header>

      <div
        className="grid flex-1
          lg:grid-cols-[1fr_1fr]"
      >
        <aside
          className="relative hidden min-w-0
            overflow-hidden border-r
            bg-gradient-to-br from-primary/10
            via-card to-background
            lg:flex lg:items-center lg:justify-center"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundImage: `
                linear-gradient(
                  to right,
                  hsl(var(--primary) / 0.07) 1px,
                  transparent 1px
                ),
                linear-gradient(
                  to bottom,
                  hsl(var(--primary) / 0.07) 1px,
                  transparent 1px
                )
              `,
              backgroundSize: "48px 48px",
              maskImage:
                "linear-gradient(to bottom, transparent, black, transparent)",
            }}
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute
              -left-24 -top-24 h-96 w-96
              rounded-full bg-primary/10 blur-3xl"
          />

          <div
            className="relative mx-auto w-full
              max-w-xl space-y-8 p-10 xl:p-16
              motion-safe:animate-in
              motion-safe:fade-in
              motion-safe:slide-in-from-left-3
              motion-safe:duration-500"
          >
            <div className="space-y-5">
              <h2
                className="text-4xl font-bold
                  leading-tight tracking-tight
                  xl:text-5xl"
              >
                Build better.
                <span className="block text-primary">
                  Learn together.
                </span>
              </h2>

              <p
                className="max-w-md text-base
                  leading-relaxed text-muted-foreground"
              >
                Get answers to technical questions,
                exchange ideas and connect with
                developers who share your interests.
              </p>
            </div>

            <div
              className="rounded-2xl border bg-card
                p-5 shadow-xl shadow-primary/5
                sm:p-6"
            >
              <div
                className="flex items-center
                  gap-2 text-xs text-muted-foreground"
              >
                <MessageSquare
                  className="h-4 w-4 text-primary"
                />

                Community preview
              </div>

              <h3
                className="mt-4 text-lg
                  font-semibold leading-snug"
              >
                How can I improve API performance?
              </h3>

              <div
                className="mt-4 rounded-xl
                  border border-emerald-500/20
                  bg-emerald-500/5 p-4"
              >
                <div
                  className="flex items-center gap-2
                    text-sm font-medium
                    text-emerald-600
                    dark:text-emerald-400"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Accepted answer
                </div>

                <p
                  className="mt-2 text-sm
                    leading-relaxed text-muted-foreground"
                >
                  Start with measuring database latency
                  and identifying redundant queries
                  before introducing caching.
                </p>
              </div>

              <div
                className="mt-5 flex items-center
                  gap-5 border-t pt-4
                  text-sm text-muted-foreground"
              >
                <div className="flex items-center gap-1.5">
                  <ArrowBigUp className="h-4 w-4" />
                  Upvote
                </div>

                <div className="flex items-center gap-1.5">
                  <MessageSquare className="h-4 w-4" />
                  Answers
                </div>

                <div
                  className="ml-auto flex
                    items-center gap-1.5"
                >
                  <Bookmark className="h-4 w-4" />
                  Save
                </div>
              </div>
            </div>
          </div>
        </aside>

        <main
          className="flex min-w-0 items-center
            justify-center px-4 py-10
            sm:px-8 sm:py-12"
        >
          <div
            className="w-full max-w-md
              motion-safe:animate-in
              motion-safe:fade-in
              motion-safe:slide-in-from-bottom-3
              motion-safe:duration-500"
          >
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
