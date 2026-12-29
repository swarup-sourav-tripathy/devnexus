"use client";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import Link from "next/link";

import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from "framer-motion";

import {
  Bookmark,
  Search,
  SearchX,
  X,
  RefreshCw,
  Loader2,
  ArrowDownWideNarrow,
} from "lucide-react";

import {
  useInfiniteBookmarks,

  type BookmarkContentType,
} from "@/hooks/queries/useBookmarks";

import type { BookmarkSort } from "@/types/api";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import {
  Card,
  CardContent,
} from "@/components/ui/card";

import { cn } from "@/lib/utils";

import BookmarkCard from "./BookmarkCard";

const categories = [
  { value: "all", label: "All" },
  { value: "doubt", label: "Doubts" },
  { value: "discussion", label: "Discussions" },
  { value: "suggestion", label: "Suggestions" },
] as const;

function BookmarkSkeleton() {
  return (
    <Card>
      <CardContent
        className="space-y-4 p-5
          motion-safe:animate-pulse"
      >
        <div className="flex justify-between">
          <div className="h-6 w-20 rounded bg-muted" />
          <div className="h-6 w-5 rounded bg-muted" />
        </div>

        <div className="h-5 w-3/4 rounded bg-muted" />

        <div className="space-y-2">
          <div className="h-3 w-full rounded bg-muted" />
          <div className="h-3 w-2/3 rounded bg-muted" />
        </div>

        <div
          className="flex items-center
            justify-between border-t pt-3"
        >
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-full bg-muted" />
            <div className="h-3 w-24 rounded bg-muted" />
          </div>

          <div className="h-3 w-20 rounded bg-muted" />
        </div>
      </CardContent>
    </Card>
  );
}

export default function BookmarksPage() {
  const reduceMotion = useReducedMotion();

  const [contentType, setContentType] =
    useState<BookmarkContentType>("all");

  const [sort, setSort] =
    useState<BookmarkSort>("newest");

  const [search, setSearch] = useState("");

  const [q, setQ] = useState("");

  // Avoid sending a request for every keystroke.
  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setQ(search.trim());
    }, 300);

    return () => {
      window.clearTimeout(timeout);
    };
  }, [search]);

  const query = useInfiniteBookmarks(
    contentType,
    20,
    {
      q: q || undefined,
      sort,
    },
  );

  const bookmarks = useMemo(
    () => [
      ...new Map(
        (query.data?.pages ?? [])
          .flatMap((page) => page.items)
          .map((item) => [
            item.id,
            item,
          ]),
      ).values(),
    ],
    [query.data],
  );

  const searching = search.trim() !== q;

  const hasFilters =
    Boolean(q) || contentType !== "all";

  function clearSearch() {
    setSearch("");
    setQ("");
  }

  function resetFilters() {
    clearSearch();
    setContentType("all");
    setSort("newest");
  }

  return (
    <section
      className="mx-auto max-w-4xl
        space-y-5 px-4 py-6 sm:px-6
        sm:py-8"
    >
      {/* Page header */}

      <div
        className="flex items-start
          justify-between gap-3"
      >
        <div>
          <h1
            className="text-2xl font-bold
              tracking-tight sm:text-3xl"
          >
            Bookmarks
          </h1>

          <p
            className="mt-1 text-sm
              text-muted-foreground"
          >
            Find and revisit your saved content.
          </p>
        </div>

        <Button
          type="button"

          variant="outline"

          size="icon"

          disabled={query.isFetching}

          aria-label="Refresh bookmarks"

          onClick={() => void query.refetch()}
        >
          <RefreshCw
            className={cn(
              "h-4 w-4",
              query.isFetching &&
                "motion-safe:animate-spin",
            )}
          />
        </Button>
      </div>

      {/* Search and sorting */}

      <div
        className="flex flex-col
          gap-3 sm:flex-row"
      >
        <div className="relative min-w-0 flex-1">
          <Search
            className="pointer-events-none
              absolute left-3 top-1/2
              h-4 w-4 -translate-y-1/2
              text-muted-foreground"
          />

          <Input
            value={search}

            onChange={(event) =>
              setSearch(event.target.value)
            }

            maxLength={100}

            aria-label="Search bookmarks"

            placeholder="Search your bookmarks..."

            className="h-11 rounded-xl pl-10 pr-10"
          />

          {search && (
            <Button
              type="button"

              variant="ghost"

              size="icon"

              aria-label="Clear search"

              onClick={clearSearch}

              className="absolute right-1
                top-1/2 h-8 w-8
                -translate-y-1/2"
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>

        <div className="relative shrink-0">
          <ArrowDownWideNarrow
            className="pointer-events-none
              absolute left-3 top-1/2
              h-4 w-4 -translate-y-1/2
              text-muted-foreground"
          />

          <select
            aria-label="Sort bookmarks"

            value={sort}

            onChange={(event) =>
              setSort(
                event.target.value === "oldest"
                  ? "oldest"
                  : "newest",
              )
            }

            className="h-11 w-full rounded-xl
              border border-input bg-background
              pl-10 pr-4 text-sm
              focus:outline-none focus:ring-2
              focus:ring-ring sm:w-auto"
          >
            <option value="newest">
              Recently saved
            </option>

            <option value="oldest">
              Oldest saved
            </option>
          </select>
        </div>
      </div>

      {/* Content categories */}

      <div
        role="group"

        aria-label="Bookmark categories"

        className="flex flex-wrap items-center gap-2"
      >
        {categories.map((category) => {
          const active =
            category.value === contentType;

          return (
            <Button
              key={category.value}

              type="button"

              size="sm"

              variant={active ? "secondary" : "ghost"}

              aria-pressed={active}

              onClick={() =>
                setContentType(category.value)
              }

              className={cn(
                "rounded-lg px-4 transition-colors",

                active
                  ? "bg-primary/10 text-primary hover:bg-primary/15"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {category.label}
            </Button>
          );
        })}
      </div>

      {/* Result status */}

      <div
        className="flex items-center
          justify-between gap-3"
      >
        <p
          aria-live="polite"

          className="text-xs text-muted-foreground"
        >
          {searching
            ? "Searching..."
            : query.isPending
              ? "Loading bookmarks..."
              : query.isError && !query.data
                ? "Bookmarks unavailable"
                : query.hasNextPage
                  ? `${bookmarks.length} bookmarks loaded`
                  : `${bookmarks.length} saved ${
                      bookmarks.length === 1
                        ? "item"
                        : "items"
                    }`}
        </p>

        {hasFilters && (
          <Button
            type="button"

            variant="ghost"

            size="sm"

            onClick={resetFilters}

            className="h-7 px-2 text-xs text-primary"
          >
            Clear filters
          </Button>
        )}
      </div>

      {/* Loading, error and content states */}

      {query.isPending ? (
        <div className="space-y-3">
          {[1, 2, 3].map((index) => (
            <BookmarkSkeleton key={index} />
          ))}
        </div>
      ) : query.isError && !query.data ? (
        <Card>
          <CardContent className="space-y-3 p-10 text-center">
            <h2 className="font-semibold">
              Unable to load bookmarks
            </h2>

            <p className="text-sm text-muted-foreground">
              Please try again.
            </p>

            <Button
              type="button"

              variant="outline"

              onClick={() => void query.refetch()}
            >
              Try again
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          {query.isRefetchError && (
            <div
              role="alert"

              className="rounded-lg border
                border-destructive/20
                bg-destructive/5 p-3
                text-sm text-destructive"
            >
              Unable to refresh bookmarks.
              Showing previously loaded content.
            </div>
          )}

          <ul className="relative space-y-3">
            <AnimatePresence
              initial={false}
              mode="popLayout"
            >
              {bookmarks.map((bookmark) => (
                <motion.li
                  key={bookmark.id}

                  layout={
                    reduceMotion ? false : "position"
                  }

                  initial={
                    reduceMotion
                      ? false
                      : { opacity: 0, y: 6 }
                  }

                  animate={{
                    opacity: 1,
                    y: 0,
                    scale: 1,
                  }}

                  exit={
                    reduceMotion
                      ? { opacity: 1 }
                      : {
                          opacity: 0,
                          scale: 0.98,
                          y: -6,
                        }
                  }

                  transition={{
                    duration: reduceMotion ? 0 : 0.18,
                    ease: "easeOut",
                  }}
                >
                  <BookmarkCard bookmark={bookmark} />
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>

          {!bookmarks.length && !searching && (
            <Card className="rounded-2xl">
              <CardContent
                className="flex flex-col
                  items-center gap-4
                  px-6 py-14 text-center"
              >
                <div
                  className="flex h-16 w-16
                    items-center justify-center
                    rounded-2xl bg-primary/10
                    text-primary"
                >
                  {hasFilters ? (
                    <SearchX className="h-7 w-7" />
                  ) : (
                    <Bookmark className="h-7 w-7" />
                  )}
                </div>

                <div className="space-y-2">
                  <h2 className="font-semibold">
                    {hasFilters
                      ? "No matching bookmarks"
                      : "Your bookmarks are empty"}
                  </h2>

                  <p
                    className="max-w-sm text-sm
                      text-muted-foreground"
                  >
                    {hasFilters
                      ? "Try another search or content category."
                      : "Save useful questions, discussions and suggestions to revisit them later."}
                  </p>
                </div>

                {hasFilters ? (
                  <Button
                    type="button"

                    variant="outline"

                    onClick={resetFilters}
                  >
                    Clear filters
                  </Button>
                ) : (
                  <Button asChild>
                    <Link href="/discover">
                      Explore community
                    </Link>
                  </Button>
                )}
              </CardContent>
            </Card>
          )}
        </>
      )}

      {/* Pagination */}

      {query.hasNextPage && !searching && (
        <div className="flex justify-center pt-2">
          <Button
            type="button"

            variant="outline"

            disabled={query.isFetching}

            onClick={() =>
              void query.fetchNextPage()
            }
          >
            {query.isFetchingNextPage ? (
              <>
                <Loader2
                  className="mr-2 h-4 w-4
                    animate-spin"
                />

                Loading...
              </>
            ) : query.isFetchNextPageError ? (
              "Retry loading more"
            ) : (
              "Load more bookmarks"
            )}
          </Button>
        </div>
      )}
    </section>
  );
}
