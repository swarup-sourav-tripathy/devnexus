"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";

import {
  Pencil,
  Hash,
} from "lucide-react";

import {
  useMyProfile,
} from "@/hooks/queries/useProfile";

import DeveloperRecommendations from
  "@/components/Profile/DeveloperRecommendations";

import { Button } from "@/components/ui/button";

const DESKTOP_QUERY = "(min-width: 1280px)";

function subscribe(callback: () => void) {
  const media = window.matchMedia(DESKTOP_QUERY);

  media.addEventListener("change", callback);

  return () => {
    media.removeEventListener("change", callback);
  };
}

function getSnapshot() {
  return window.matchMedia(DESKTOP_QUERY).matches;
}

function getServerSnapshot() {
  return false;
}

function FeedSidebarContent() {
  const profile = useMyProfile();

  const interests = profile.data?.tags ?? [];

  return (
    <div className="space-y-4">
      <DeveloperRecommendations
        mode="for-you"
        compact
      />

      <section
        className="
          rounded-xl border bg-card p-4
        "
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">
            Your interests
          </h2>

          <Button
            variant="ghost"
            size="icon"
            asChild
            className="h-7 w-7"
          >
            <Link
              href="/profile/edit"
              aria-label="Edit your interests"
            >
              <Pencil className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>

        {profile.isPending ? (
          <div
            className="
              mt-3 flex flex-wrap gap-2
              motion-safe:animate-pulse
            "
          >
            {[1, 2, 3].map((index) => (
              <div
                key={index}
                className="h-6 w-14 rounded-md bg-muted"
              />
            ))}
          </div>
        ) : profile.isError && !profile.data ? (
          <div className="mt-3 space-y-2">
            <p className="text-xs text-muted-foreground">
              Unable to load your interests.
            </p>

            <Button
              variant="ghost"
              size="sm"
              disabled={profile.isFetching}
              onClick={() => void profile.refetch()}
            >
              Retry
            </Button>
          </div>
        ) : interests.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {interests.map((tag) => (
              <Link
                key={tag}
                href={`/users?tag=${encodeURIComponent(tag)}`}
                aria-label={`Discover developers interested in ${tag}`}
                className="
                  inline-flex max-w-full items-center
                  gap-1 rounded-lg border bg-muted/40
                  px-2.5 py-1.5 text-xs
                  transition-colors hover:border-primary/30
                  hover:text-primary
                "
              >
                <Hash className="h-3 w-3 shrink-0 text-primary" />

                <span className="truncate">
                  {tag}
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="mt-3 space-y-3">
            <p className="text-xs leading-relaxed text-muted-foreground">
              Add your technology interests to
              improve your personalized recommendations.
            </p>

            <Button
              variant="outline"
              size="sm"
              asChild
              className="w-full"
            >
              <Link href="/profile/edit">
                Add interests
              </Link>
            </Button>
          </div>
        )}
      </section>
    </div>
  );
}

export default function FeedSidebar() {
  const isDesktop = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );

  return (
    <aside
      aria-label="Community recommendations"
      className="
        sticky top-20 hidden self-start
        max-h-[calc(100dvh-6rem)]
        min-w-0 overflow-y-auto
        xl:block
      "
    >
      {isDesktop && <FeedSidebarContent />}
    </aside>
  );
}
