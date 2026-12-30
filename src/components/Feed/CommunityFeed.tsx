"use client";

import { useState } from "react";

import Link from "next/link";

import {
  Loader2,
  RefreshCw,
  Compass,
  Plus,
} from "lucide-react";

import {
  motion,
  LayoutGroup,
  useReducedMotion,
} from "framer-motion";

import { useFeed } from "@/hooks/queries/useFeed";
import { useUIStore } from "@/store/ui.store";

import type {
  FeedScope,
  FeedContentType,
} from "@/types/api";

import { Button } from "@/components/ui/button";

import {
  Card,
  CardContent,
} from "@/components/ui/card";

import { cn } from "@/lib/utils";

import FeedCard from "./FeedCard";
import FeedSidebar from "./FeedSidebar";

interface CommunityFeedProps {
  feedScope?: FeedScope;
}

const categories: {
  value: FeedContentType;
  label: string;
}[] = [
  { value: "all", label: "All" },
  { value: "doubt", label: "Doubts" },
  { value: "discussion", label: "Discussions" },
  { value: "suggestion", label: "Suggestions" },
];

function FeedSkeleton() {
  return (
    <div
      aria-label="Loading feed"
      aria-busy="true"
      className="space-y-4"
    >
      {[1, 2, 3].map((index) => (
        <Card key={index}>
          <CardContent
            className="
              space-y-4 p-4
              motion-safe:animate-pulse
            "
          >
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-muted" />

              <div className="flex-1 space-y-2">
                <div className="h-3 w-32 rounded bg-muted" />
                <div className="h-3 w-24 rounded bg-muted" />
              </div>

              <div className="h-6 w-16 rounded-lg bg-muted" />
            </div>

            <div className="h-4 w-3/4 rounded bg-muted" />

            <div className="space-y-2">
              <div className="h-3 w-full rounded bg-muted" />
              <div className="h-3 w-4/5 rounded bg-muted" />
            </div>

            <div className="h-8 rounded bg-muted" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export default function CommunityFeed({
  feedScope = "personalized",
}: CommunityFeedProps) {
  const reduceMotion = useReducedMotion();

  const [manualRefreshing, setManualRefreshing] =
    useState(false);

  const contentType = useUIStore(
    (state) => state.feedContentType,
  );

  const setContentType = useUIStore(
    (state) => state.setFeedContentType,
  );

  const feed = useFeed(20, feedScope);

  // Preserve immediate rendering of newly published
  // content while Stream synchronization runs.
  const items = [
    ...new Map(
      [
        ...feed.publishedItems,

        ...(feed.data?.pages ?? [])
          .flatMap((page) => page.items),
      ].map((item) => [item.id, item]),
    ).values(),
  ];

  async function refreshFeed() {
    if (
      manualRefreshing ||
      feed.isFetching
    ) {
      return;
    }

    setManualRefreshing(true);

    try {
      await feed.refetch({
        cancelRefetch: false,
      });
    } finally {
      setManualRefreshing(false);
    }
  }

  return (
    <section
      className="
        mx-auto grid max-w-[1200px]
        items-start gap-5
        px-3 py-5 sm:px-6 sm:py-7

        xl:grid-cols-[minmax(0,1fr)_280px]
        2xl:grid-cols-[minmax(0,1fr)_304px]
        xl:gap-6
      "
    >
      {/* Main feed column */}
      <div
        className="
          mx-auto w-full min-w-0 max-w-3xl
          space-y-4
          xl:mx-0 xl:max-w-none
        "
      >
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-2xl font-bold tracking-tight">
            {feedScope === "personalized"
              ? "For you"
              : "Discover"}
          </h1>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              disabled={
                feed.isFetching ||
                manualRefreshing
              }
              aria-label="Refresh feed"
              aria-busy={manualRefreshing}
              onClick={() => void refreshFeed()}
              className="rounded-lg"
            >
              <RefreshCw
                className={cn(
                  "h-4 w-4",
                  manualRefreshing &&
                    "motion-safe:animate-spin",
                )}
              />
            </Button>

            <Button
              asChild
              className="gap-2 rounded-lg"
            >
              <Link href="/create">
                <Plus className="h-4 w-4" />
                Create
              </Link>
            </Button>
          </div>
        </div>

        {/* Quick scope switching on smaller screens.
            Desktop already has Home / Discover in sidebar. */}
        <nav
          aria-label="Feed scope"
          className="
            grid grid-cols-2 gap-1 rounded-xl
            border bg-card p-1 lg:hidden
          "
        >
          <Link
            href="/home"
            aria-current={
              feedScope === "personalized"
                ? "page"
                : undefined
            }
            className={cn(
              "rounded-lg px-3 py-2 text-center",
              "text-sm font-medium transition-colors",

              feedScope === "personalized"
                ? "bg-primary/10 text-primary"
                : "text-muted-foreground hover:bg-accent",
            )}
          >
            For you
          </Link>

          <Link
            href="/discover"
            aria-current={
              feedScope === "discover"
                ? "page"
                : undefined
            }
            className={cn(
              "rounded-lg px-3 py-2 text-center",
              "text-sm font-medium transition-colors",

              feedScope === "discover"
                ? "bg-primary/10 text-primary"
                : "text-muted-foreground hover:bg-accent",
            )}
          >
            Discover
          </Link>
        </nav>

        {/* Animated content filters */}
        <LayoutGroup id="feed-content-filters">
          <div
            role="group"
            aria-label="Filter community content"
            className="
              flex flex-wrap items-center gap-1
              rounded-xl border bg-card p-1.5
            "
          >
            {categories.map((category) => {
              const selected =
                contentType === category.value;

              return (
                <Button
                  key={category.value}
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-pressed={selected}
                  onClick={() => {
                    setContentType(category.value);
                  }}
                  className={cn(
                    "relative isolate rounded-lg",
                    "px-3 text-sm sm:px-4",

                    selected
                      ? "font-semibold text-primary hover:text-primary"
                      : "text-muted-foreground",
                  )}
                >
                  {selected && (
                    <motion.span
                      aria-hidden="true"
                      layoutId={
                        reduceMotion
                          ? undefined
                          : "active-feed-filter"
                      }
                      transition={{
                        type: "spring",
                        stiffness: 400,
                        damping: 35,
                      }}
                      className="
                        pointer-events-none
                        absolute inset-0 -z-10
                        rounded-lg bg-primary/10
                      "
                    />
                  )}

                  {category.label}
                </Button>
              );
            })}
          </div>
        </LayoutGroup>

        {/* Feed states */}
        {feed.isPending && !items.length ? (
          <FeedSkeleton />
        ) : feed.isError &&
          !feed.data &&
          !items.length ? (
          <Card>
            <CardContent className="space-y-4 p-8 text-center">
              <h2 className="font-semibold">
                Unable to load your feed
              </h2>

              <p className="text-sm text-muted-foreground">
                Check your connection and try again.
              </p>

              <Button
                variant="outline"
                disabled={feed.isFetching}
                onClick={() => void refreshFeed()}
              >
                Try again
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3.5">
            {feed.isError &&
              !feed.isFetchNextPageError &&
              items.length > 0 && (
                <div
                  role="status"
                  className="
                    flex flex-wrap items-center
                    justify-between gap-2
                    rounded-lg border
                    bg-muted/40 px-4 py-2
                    text-xs text-muted-foreground
                  "
                >
                  Couldn&apos;t refresh the feed.
                  Showing available content.

                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={feed.isFetching}
                    onClick={() => void refreshFeed()}
                  >
                    Retry
                  </Button>
                </div>
              )}

            {items.map((item) => (
              <FeedCard
                key={item.id}
                item={item}
              />
            ))}

            {!items.length &&
              !feed.hasNextPage && (
                <Card>
                  <CardContent
                    className="
                      flex flex-col items-center
                      gap-3 p-10 text-center
                    "
                  >
                    <div
                      className="
                        grid h-14 w-14 place-items-center
                        rounded-2xl bg-primary/10
                        text-primary
                      "
                    >
                      <Compass className="h-7 w-7" />
                    </div>

                    <h2 className="font-semibold">
                      No content found
                    </h2>

                    <p className="max-w-sm text-sm text-muted-foreground">
                      Explore the community or choose
                      another content category.
                    </p>

                    <div className="flex flex-wrap justify-center gap-2">
                      {contentType !== "all" && (
                        <Button
                          variant="outline"
                          onClick={() =>
                            setContentType("all")
                          }
                        >
                          Clear filter
                        </Button>
                      )}

                      {feedScope !== "discover" && (
                        <Button
                          variant="outline"
                          asChild
                        >
                          <Link href="/discover">
                            Explore community
                          </Link>
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )}
          </div>
        )}

        {/* Pagination */}
        {feed.hasNextPage && (
          <div className="flex justify-center py-4">
            <Button
              variant="outline"
              disabled={feed.isFetching}
              onClick={() =>
                void feed.fetchNextPage()
              }
            >
              {feed.isFetchingNextPage ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 motion-safe:animate-spin" />
                  Loading...
                </>
              ) : feed.isFetchNextPageError ? (
                "Retry loading more"
              ) : (
                "Load more"
              )}
            </Button>
          </div>
        )}
      </div>

      {/* Desktop recommendations */}
      <FeedSidebar />
    </section>
  );
}
