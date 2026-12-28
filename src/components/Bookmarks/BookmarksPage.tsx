"use client";

import { useState } from "react";

import Link from "next/link";

import {
  Bookmark,
  Loader2,
  RefreshCw,
} from "lucide-react";

import {
  useInfiniteBookmarks,
  type BookmarkContentType,
} from "@/hooks/queries/useBookmarks";

import { Button } from "@/components/ui/button";

import {
  Card,
  CardContent,
} from "@/components/ui/card";

import {
  Tabs,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";

import BookmarkCard from "./BookmarkCard";

export default function BookmarksPage() {
  const [contentType, setContentType] =
    useState<BookmarkContentType>("all");

  const query = useInfiniteBookmarks(
    contentType,
  );

  const bookmarks = [
    ...new Map(
      (query.data?.pages ?? [])
        .flatMap((page) => page.items)
        .map((item) => [
          item.id,
          item,
        ]),
    ).values(),
  ];

  return (
    <section className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Bookmarks
          </h1>

          <p className="mt-1 text-sm text-muted-foreground">
            Your saved community content.
          </p>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          disabled={query.isFetching}
          aria-label="Refresh bookmarks"
          onClick={() => void query.refetch()}
        >
          <RefreshCw
            className={`h-4 w-4 ${
              query.isFetching
                ? "animate-spin"
                : ""
            }`}
          />
        </Button>
      </div>

      <Tabs
        value={contentType}
        onValueChange={(value) => {
          if (
            value === "all" ||
            value === "doubt" ||
            value === "discussion" ||
            value === "suggestion"
          ) {
            setContentType(value);
          }
        }}
      >
        <TabsList className="h-auto w-full flex-wrap">
          <TabsTrigger value="all">
            All
          </TabsTrigger>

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

      {query.isPending ? (
        <div className="space-y-4">
          {[1, 2, 3].map((index) => (
            <Card key={index}>
              <CardContent className="animate-pulse space-y-4 p-5">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-full bg-muted" />

                  <div className="space-y-2">
                    <div className="h-3 w-32 rounded bg-muted" />

                    <div className="h-3 w-24 rounded bg-muted" />
                  </div>
                </div>

                <div className="h-4 w-3/4 rounded bg-muted" />

                <div className="h-10 rounded bg-muted" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : query.isError && !query.data ? (
        <Card>
          <CardContent className="space-y-4 p-8 text-center">
            <h2 className="font-semibold">
              Unable to load bookmarks
            </h2>

            <Button
              variant="outline"
              onClick={() => void query.refetch()}
            >
              Try again
            </Button>
          </CardContent>
        </Card>
      ) : !bookmarks.length ? (
        <Card>
          <CardContent
            className="
              flex flex-col items-center gap-3
              p-10 text-center
            "
          >
            <Bookmark className="h-10 w-10 text-muted-foreground" />

            <h2 className="font-semibold">
              No bookmarks found
            </h2>

            <p className="max-w-sm text-sm text-muted-foreground">
              {contentType === "all"
                ? "Save useful questions and posts to revisit them here."
                : "You have no saved content in this category."}
            </p>

            {contentType !== "all" ? (
              <Button
                variant="outline"
                onClick={() =>
                  setContentType("all")
                }
              >
                View all bookmarks
              </Button>
            ) : (
              <Button variant="outline" asChild>
                <Link href="/discover">
                  Explore community
                </Link>
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {bookmarks.map((bookmark) => (
            <BookmarkCard
              key={bookmark.id}
              bookmark={bookmark}
            />
          ))}
        </div>
      )}

      {query.hasNextPage && (
        <div className="flex justify-center">
          <Button
            variant="outline"
            disabled={query.isFetching}
            onClick={() =>
              void query.fetchNextPage()
            }
          >
            {query.isFetchingNextPage ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />

                Loading...
              </>
            ) : query.isFetchNextPageError ? (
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
