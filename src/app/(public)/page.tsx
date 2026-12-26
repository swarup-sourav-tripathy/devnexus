import Link from "next/link";

import {
  ArrowRight,
  MessageSquare,
  FolderOpen,
  Sparkles,
  Code,
  Users,
  Search,
} from "lucide-react";

import { Button } from "@/components/ui/button";

const features = [
  {
    title: "Developer Community",
    description:
      "Ask questions, discuss technical challenges, share suggestions and learn from other developers.",
    icon: MessageSquare,
  },
  {
    title: "Cloud Workspace",
    description:
      "Organize your development resources, files and documents in a personal cloud workspace.",
    icon: FolderOpen,
    planned: true,
  },
  {
    title: "AI Workspace",
    description:
      "Explore AI-assisted development, document analysis, semantic search and interactive code previews.",
    icon: Sparkles,
    planned: true,
  },
];

export default function LandingPage() {
  return (
    <>
      <section
        className="mx-auto grid max-w-6xl items-center
          gap-12 px-6 py-20 lg:grid-cols-2 lg:py-28"
      >
        <div>
          <p className="mb-5 text-sm font-semibold text-primary">
            Developer community & workspace
          </p>

          <h1
            className="text-4xl font-bold leading-tight
              tracking-tight sm:text-5xl lg:text-6xl"
          >
            Build better.
            <span className="block text-primary">
              Learn together.
            </span>
          </h1>

          <p
            className="mt-6 max-w-xl text-lg
              leading-relaxed text-muted-foreground"
          >
            DevNexus brings developer knowledge sharing,
            cloud resources and AI-powered development into
            a unified workspace.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Button size="lg" asChild>
              <Link href="/signup">
                Create an account
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>

            <Button
              size="lg"
              variant="outline"
              asChild
            >
              <Link href="/signin">
                Sign in
              </Link>
            </Button>
          </div>
        </div>

        {/* Illustrative community preview */}
        <div
          className="overflow-hidden rounded-2xl
            border bg-card shadow-sm"
        >
          <div
            className="flex items-center justify-between
              border-b px-5 py-4"
          >
            <div className="flex items-center gap-2">
              <Code className="h-5 w-5 text-primary" />

              <span className="font-semibold">
                Community preview
              </span>
            </div>

            <Search className="h-5 w-5 text-muted-foreground" />
          </div>

          <div className="space-y-4 p-5">
            <div className="flex flex-wrap gap-2">
              {[
                "All",
                "Doubts",
                "Discussions",
                "Suggestions",
              ].map((item, index) => (
                <span
                  key={item}
                  className={
                    index === 0
                      ? "rounded-md bg-primary px-3 py-1.5 text-xs text-primary-foreground"
                      : "rounded-md bg-secondary px-3 py-1.5 text-xs text-secondary-foreground"
                  }
                >
                  {item}
                </span>
              ))}
            </div>

            <div className="space-y-3 rounded-xl border p-4">
              <div className="flex items-center gap-3">
                <span
                  className="flex h-9 w-9 items-center
                    justify-center rounded-full bg-accent
                    font-medium text-accent-foreground"
                >
                  AD
                </span>

                <div>
                  <p className="text-sm font-medium">
                    Alex Developer
                  </p>

                  <p className="text-xs text-muted-foreground">
                    Example discussion
                  </p>
                </div>
              </div>

              <h2 className="font-semibold">
                How do you handle background jobs in
                Next.js applications?
              </h2>

              <p className="text-sm text-muted-foreground">
                Exploring reliable event processing with
                PostgreSQL and the transactional outbox
                pattern.
              </p>

              <div className="flex flex-wrap gap-2">
                {["Next.js", "PostgreSQL", "System Design"].map(
                  (tag) => (
                    <span
                      key={tag}
                      className="rounded-md bg-secondary
                        px-2 py-1 text-xs"
                    >
                      {tag}
                    </span>
                  ),
                )}
              </div>
            </div>

            <div
              className="flex items-center gap-3 rounded-xl
                border p-4 text-sm text-muted-foreground"
            >
              <Users className="h-5 w-5 text-primary" />

              Connect with developers and share knowledge.
            </div>
          </div>
        </div>
      </section>

      <section className="border-t bg-card">
        <div className="mx-auto max-w-6xl px-6 py-16">
          <h2 className="text-3xl font-bold tracking-tight">
            One platform. Three capabilities.
          </h2>

          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {features.map((feature) => {
              const Icon = feature.icon;

              return (
                <article
                  key={feature.title}
                  className="rounded-xl border
                    bg-background p-6"
                >
                  <div className="flex items-center justify-between">
                    <div
                      className="flex h-11 w-11 items-center
                        justify-center rounded-lg bg-accent
                        text-accent-foreground"
                    >
                      <Icon className="h-5 w-5" />
                    </div>

                    {feature.planned && (
                      <span className="text-xs text-muted-foreground">
                        Planned
                      </span>
                    )}
                  </div>

                  <h3 className="mt-5 text-lg font-semibold">
                    {feature.title}
                  </h3>

                  <p
                    className="mt-3 text-sm leading-relaxed
                      text-muted-foreground"
                  >
                    {feature.description}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-16 text-center">
        <h2 className="text-3xl font-bold tracking-tight">
          Start your journey with DevNexus.
        </h2>

        <Button size="lg" asChild className="mt-6">
          <Link href="/signup">
            Get started
            <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
        </Button>
      </section>
    </>
  );
}
