"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  Loader2,
  RefreshCw,
  Compass,
  Plus,
} from "lucide-react";

import { useFeed } from "@/hooks/queries/useFeed";
import { useUIStore } from "@/store/ui.store";

import type {
  FeedScope,
  FeedContentType,
} from "@/types/api";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

import {
  Tabs,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";

import FeedCard from "./FeedCard";

interface CommunityFeedProps {
  feedScope?: FeedScope;
}

export default function CommunityFeed({
  feedScope = "personalized",
}: CommunityFeedProps) {
  const router = useRouter();

  function setFeedScope(scope: FeedScope) {
    if (scope === feedScope) {
      return;
    }

    router.push(
      scope === "discover"
        ? "/discover"
        : "/home",
    );
  }

  const contentType = useUIStore(
    (state) => state.feedContentType,
  );

  const setContentType = useUIStore(
    (state) => state.setFeedContentType,
  );

  const feed = useFeed(20, feedScope);

  const items = [
    ...new Map(
      [
        ...feed.publishedItems,
        ...(feed.data?.pages ?? [])
          .flatMap((page) => page.items),
      ]
        .map((item) => [item.id, item]),
    ).values(),
  ];

  return (
    <section
      className="mx-auto max-w-3xl
        space-y-5 px-4 py-6 sm:px-6"
    >
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight">
          Community
        </h1>

        <div className="flex items-center gap-2">
          <Button asChild className="gap-2">
            <Link href="/create">
              <Plus className="h-4 w-4" />
              Create
            </Link>
          </Button>

          <Button
            variant="ghost"
            size="icon"
            disabled={feed.isFetching}
            aria-label="Refresh feed"
            onClick={() => void feed.refetch()}
          >
            <RefreshCw
              className={`h-4 w-4 ${
                feed.isFetching ? "animate-spin" : ""
              }`}
            />
          </Button>
        </div>
      </div>

      <Tabs
        value={feedScope}
        onValueChange={(value) => {
          if (
            value === "personalized" ||
            value === "discover"
          ) {
            setFeedScope(value);
          }
        }}
      >
        <TabsList className="grid h-11 w-full grid-cols-2">
          <TabsTrigger value="personalized">
            For you
          </TabsTrigger>

          <TabsTrigger value="discover">
            Discover
          </TabsTrigger>
        </TabsList>
      </Tabs>

      <Tabs
        value={contentType}
        onValueChange={(value) =>
          setContentType(value as FeedContentType)
        }
      >
        <TabsList className="h-auto w-full flex-wrap">
          <TabsTrigger value="all">All</TabsTrigger>

          <TabsTrigger value="doubt">
            Doubts
          </TabsTrigger>

          <TabsTrigger value="discussion">
            Discussions
          </TabsTrigger>

          <TabsTrigger value="suggestion">
            Suggestions
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {feed.isPending && !items.length ? (
        <div className="space-y-4">
          {[1, 2, 3].map((index) => (
            <Card key={index}>
              <CardContent className="animate-pulse
                space-y-4 p-5">
                <div className="flex items-center gap-3">
                  <div className="h-11 w-11
                    rounded-full bg-muted" />

                  <div className="flex-1 space-y-2">
                    <div className="h-3 w-32
                      rounded bg-muted" />

                    <div className="h-3 w-24
                      rounded bg-muted" />
                  </div>
                </div>

                <div className="h-4 w-3/4
                  rounded bg-muted" />

                <div className="h-12 rounded bg-muted" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : feed.isError && !feed.data && !items.length ? (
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
              onClick={() => void feed.refetch()}
            >
              Try again
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {items.map((item) => (
            <FeedCard key={item.id} item={item} />
          ))}

          {!items.length && !feed.hasNextPage && (
            <Card>
              <CardContent className="flex flex-col
                items-center gap-3 p-10 text-center">
                <Compass
                  className="h-10 w-10 text-muted-foreground"
                />

                <h2 className="font-semibold">
                  No content found
                </h2>

                <p className="max-w-sm text-sm
                  text-muted-foreground">
                  Try exploring the community or
                  selecting a different content category.
                </p>

                {feedScope !== "discover" && (
                  <Button
                    variant="outline"
                    onClick={() => setFeedScope("discover")}
                  >
                    Explore community
                  </Button>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {feed.hasNextPage && (
        <div className="flex justify-center py-4">
          <Button
            variant="outline"
            disabled={feed.isFetching}
            onClick={() => void feed.fetchNextPage()}
          >
            {feed.isFetchingNextPage ? (
              <>
                <Loader2
                  className="mr-2 h-4 w-4 animate-spin"
                />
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
    </section>
  );
}
