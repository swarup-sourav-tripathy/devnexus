import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Bookmark,
  Braces,
  CircleHelp,
  FolderOpen,
  Lightbulb,
  MessagesSquare,
  Search,
  Sparkles,
  Users,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import CommunityPreview from "@/components/Landing/CommunityPreview";
import HeroSpotlight from
  "@/components/Landing/HeroSpotlight";
import {
  LandingMotion,
  Reveal,
} from "@/components/Landing/LandingMotion";

import styles from "./landing.module.css";

export const metadata: Metadata = {
  title: "DevNexus | Build better. Learn together.",
  description:
    "Ask technical questions, share ideas and connect with developers. Explore the DevNexus community and its planned cloud and AI workspaces.",
};

const communityFeatures = [
  {
    title: "Find answers",
    description:
      "Ask technical questions, include code snippets and discover solutions from fellow developers.",
    icon: CircleHelp,
  },
  {
    title: "Exchange ideas",
    description:
      "Discuss architecture, share useful suggestions and learn from different approaches.",
    icon: MessagesSquare,
  },
  {
    title: "Build your network",
    description:
      "Discover developers through shared interests and contributions, and follow the people you learn from.",
    icon: Users,
  },
] as const;

export default function LandingPage() {
  return (
    <LandingMotion>
      <HeroSpotlight
        className={styles.hero}
        gridClassName={styles.heroGrid}
        spotlightClassName={styles.heroSpotlight}
      >
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-14 lg:px-8 lg:py-24">
          <Reveal entrance="load" className="min-w-0">
            <div className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-primary">
              <Braces className="h-4 w-4" aria-hidden="true" />
              The developer community
            </div>

            <h1 id="hero-title" className="text-[clamp(2.75rem,5vw,4.75rem)] font-bold leading-[1.06] tracking-[-0.055em]">
              Build better.
              <span className={`block ${styles.headlineAccent}`}>
                Learn together.
              </span>
            </h1>

            <p className="mt-6 max-w-lg text-base leading-relaxed text-muted-foreground sm:text-lg">
              Turn technical questions into conversations, discover
              new perspectives, and build connections with developers
              who share your curiosity.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button asChild size="lg" className="h-12 gap-2 rounded-xl px-6 shadow-lg shadow-primary/15 motion-safe:transition-transform motion-safe:hover:-translate-y-0.5">
                <Link href="/signup">
                  Get started
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="h-12 rounded-xl bg-background/80 px-6">
                <a href="#community">Explore features</a>
              </Button>
            </div>

            <p className="mt-4 text-sm text-muted-foreground">
              Already have an account?{" "}
              <Link href="/signin" className="font-medium text-primary underline-offset-4 hover:underline">
                Sign in
              </Link>
            </p>
          </Reveal>

          <Reveal entrance="load" delay={0.09} className={styles.previewWrap}>
            <CommunityPreview />
          </Reveal>
        </div>
      </HeroSpotlight>

      <section id="community" aria-labelledby="community-title" className="scroll-mt-24 border-t">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <Reveal className="max-w-2xl">
            <h2 id="community-title" className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Learn from the community.
            </h2>
            <p className="mt-3 text-base leading-relaxed text-muted-foreground sm:text-lg">
              From a first question to a thoughtful engineering discussion,
              participate in a space built around sharing knowledge.
            </p>
          </Reveal>

          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {communityFeatures.map(({ title, description, icon: Icon }, index) => (
              <Reveal key={title} className="h-full" delay={index * 0.055}>
                <article className={`${styles.featureSurface} h-full rounded-2xl border p-6 motion-safe:transition-colors hover:border-primary/40 sm:p-7`}>
                  <div className="grid h-11 w-11 place-items-center rounded-xl bg-accent text-accent-foreground">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-5 text-xl font-semibold tracking-tight">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section id="roadmap" aria-labelledby="roadmap-title" className="scroll-mt-24 border-t bg-muted/25">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <Reveal className="max-w-2xl">
            <h2 id="roadmap-title" className="text-3xl font-semibold tracking-tight sm:text-4xl">
              One platform. Three capabilities.
            </h2>
            <p className="mt-3 text-base leading-relaxed text-muted-foreground sm:text-lg">
              The developer community is available now. Cloud storage
              and AI-powered development tools are on the roadmap.
            </p>
          </Reveal>

          <div className="mt-8 grid gap-4 lg:grid-cols-2">
            <Reveal className="lg:row-span-2">
              <article className={`${styles.featureSurface} flex h-full min-h-0 flex-col rounded-2xl border p-6 sm:p-8`}>
                <div className="flex items-center justify-between gap-3">
                  <div className="grid h-12 w-12 place-items-center rounded-xl bg-primary text-primary-foreground">
                    <MessagesSquare className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <span className="text-xs font-medium text-primary">Available now</span>
                </div>
                <h3 className="mt-6 text-2xl font-semibold tracking-tight">Developer Community</h3>
                <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
                  Ask doubts, discuss engineering challenges, share
                  suggestions, and discover developers who match your interests.
                </p>

                <div className="mt-7 grid gap-3 sm:grid-cols-2">
                  {[
                    { icon: Braces, label: "Rich-text and code" },
                    { icon: Lightbulb, label: "Questions and answers" },
                    { icon: Search, label: "Keyword search" },
                    { icon: Bookmark, label: "Saved content" },
                  ].map(({ icon: Icon, label }) => (
                    <div key={label} className="flex items-center gap-3 rounded-xl border bg-background/60 p-3.5 text-sm">
                      <Icon className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                      {label}
                    </div>
                  ))}
                </div>

                <div className="mt-auto pt-8">
                  <Button asChild className="gap-2">
                    <Link href="/signup">
                      Join the community
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </Button>
                </div>
              </article>
            </Reveal>

            <Reveal delay={0.06} className="h-full">
              <article className={`${styles.featureSurface} h-full rounded-2xl border p-6 sm:p-7`}>
                <div className="flex items-center justify-between gap-3">
                  <div className="grid h-11 w-11 place-items-center rounded-xl bg-accent text-accent-foreground">
                    <FolderOpen className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <span className="text-xs text-muted-foreground">Planned</span>
                </div>
                <h3 className="mt-4 text-xl font-semibold tracking-tight">Cloud Workspace</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
                  Organize your development resources, documents and files
                  in a personal cloud workspace.
                </p>
              </article>
            </Reveal>

            <Reveal delay={0.12} className="h-full">
              <article className={`${styles.featureSurface} h-full rounded-2xl border p-6 sm:p-7`}>
                <div className="flex items-center justify-between gap-3">
                  <div className="grid h-11 w-11 place-items-center rounded-xl bg-accent text-accent-foreground">
                    <Sparkles className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <span className="text-xs text-muted-foreground">Planned</span>
                </div>
                <h3 className="mt-4 text-xl font-semibold tracking-tight">AI Workspace</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
                  Explore AI-assisted development, semantic search,
                  document analysis and interactive code previews.
                </p>
              </article>
            </Reveal>
          </div>
        </div>
      </section>

      <section aria-labelledby="join-title" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-20 lg:px-8">
        <Reveal>
          <div className={`${styles.cta} rounded-2xl border px-5 py-12 text-center sm:rounded-3xl sm:px-8 sm:py-16`}>
            <h2 id="join-title" className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Every great idea starts with a conversation.
            </h2>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Button asChild size="lg" className="gap-2 rounded-xl">
                <Link href="/signup">
                  Create your account
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="rounded-xl bg-background/70">
                <Link href="/signin">Sign in</Link>
              </Button>
            </div>
          </div>
        </Reveal>
      </section>
    </LandingMotion>
  );
}
