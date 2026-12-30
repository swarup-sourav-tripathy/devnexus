"use client";

import { useRef, useState } from "react";
import Link from "next/link";

import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Hash,
  Loader2,
  MessageSquare,
  RefreshCw,
  Search,
} from "lucide-react";

import { useSearch } from "@/hooks/queries/useSearch";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import TagComponent from "@/components/Utils/TagComponent";
import { cn } from "@/lib/utils";

import {
  getExactHashtag,
  getSearchResultHref,
  SearchHighlight,
  searchContentStyles,
} from "./SearchPresentation";

import type {
  SearchParams,
  SearchResult,
} from "@/types/api";

type ContentFilter = NonNullable<SearchParams["contentType"]>;

const filters = [
  { value: "all", label: "All" },
  { value: "doubt", label: "Doubts" },
  { value: "discussion", label: "Discussions" },
  { value: "suggestion", label: "Suggestions" },
] as const satisfies readonly { value: ContentFilter; label: string }[];

const dateFormatter = new Intl.DateTimeFormat("en", {
  year: "numeric",
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? dateFormatter.format(date) : null;
}

function SearchResultCard({
  result,
  query,
}: {
  result: SearchResult;
  query: string;
}) {
  const style = searchContentStyles[result.contentType];
  const Icon = style.icon;
  const href = getSearchResultHref(result);
  const date = formatDate(result.createdAt);

  return (
    <Card className="group overflow-hidden rounded-xl transition-colors hover:border-primary/40">
      <CardContent className="space-y-3 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className={cn("inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium", style.color)}>
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
            {style.label}
          </span>

          {date && (
            <time dateTime={result.createdAt} className="text-xs text-muted-foreground">
              {date}
            </time>
          )}
        </div>

        <div className="space-y-2">
          <Link
            href={href}
            prefetch={false}
            className="flex items-start justify-between gap-3 rounded-sm outline-none transition-colors hover:text-primary focus-visible:ring-2 focus-visible:ring-ring"
          >
            <h2 className="min-w-0 break-words text-base font-semibold leading-snug tracking-tight sm:text-lg">
              <SearchHighlight text={result.title} query={query} />
            </h2>
            <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-colors motion-safe:group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden="true" />
          </Link>

          {result.matchedAnswerId && (
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-primary">
              <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
              Matching answer
            </div>
          )}

          <p className="line-clamp-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-muted-foreground">
            <SearchHighlight
              text={result.excerpt}
              query={query}
              fromHeadline
            />
          </p>
        </div>

        <TagComponent tags={result.tags} />
      </CardContent>
    </Card>
  );
}

function SearchSkeleton() {
  return (
    <div className="space-y-3" role="status" aria-label="Loading search results">
      <span className="sr-only">Loading search results...</span>
      {[0, 1, 2, 3].map((key) => (
        <Card key={key} className="rounded-xl" aria-hidden="true">
          <CardContent className="space-y-4 p-4 sm:p-5">
            <div className="h-5 w-24 rounded bg-muted motion-safe:animate-pulse" />
            <div className="h-5 w-3/4 rounded bg-muted motion-safe:animate-pulse" />
            <div className="space-y-2">
              <div className="h-3 w-full rounded bg-muted motion-safe:animate-pulse" />
              <div className="h-3 w-2/3 rounded bg-muted motion-safe:animate-pulse" />
            </div>
            <div className="flex gap-2">
              <div className="h-6 w-16 rounded bg-muted motion-safe:animate-pulse" />
              <div className="h-6 w-20 rounded bg-muted motion-safe:animate-pulse" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export default function SearchResults({
  query,
}: {
  query: string;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const [contentType, setContentType] = useState<ContentFilter>("all");
  const [cursors, setCursors] = useState<string[]>([]);

  const cursor = cursors[cursors.length - 1];
  const tag = getExactHashtag(query);

  const results = useSearch({
    q: query,
    mode: "keyword",
    contentType,
    limit: 20,
    ...(cursor ? { cursor } : {}),
  });

  const items = results.data?.items;
  const nextCursor = results.data?.nextCursor;

  function changeFilter(value: string) {
    const next = filters.find((filter) => filter.value === value);

    if (!next || next.value === contentType) return;

    setContentType(next.value);
    setCursors([]);
  }

  function scrollToTop() {
    sectionRef.current?.scrollIntoView({ block: "start" });
  }

  function previousPage() {
    setCursors((previous) => previous.slice(0, -1));
    scrollToTop();
  }

  function nextPage() {
    if (!nextCursor) return;

    setCursors((previous) => [...previous, nextCursor]);
    scrollToTop();
  }

  return (
    <section
      ref={sectionRef}
      className="mx-auto max-w-5xl scroll-mt-24 space-y-5 px-4 py-8 sm:px-6 sm:py-10"
    >
      <header className="space-y-2">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            {tag ? <Hash className="h-5 w-5" aria-hidden="true" /> : <Search className="h-5 w-5" aria-hidden="true" />}
          </div>

          <div className="min-w-0">
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              {tag ? "Tagged content" : "Search results"}
            </h1>
            <p className="mt-0.5 break-words text-sm text-muted-foreground">
              {tag ? (
                <span className="font-medium text-primary">#{tag}</span>
              ) : (
                <>Results for <span className="font-medium text-foreground">“{query}”</span></>
              )}
            </p>
          </div>
        </div>
      </header>

      <div
        role="group"
        aria-label="Filter content type"
        className="grid w-full grid-cols-2 gap-1 rounded-lg bg-muted p-1 sm:grid-cols-4"
      >
        {filters.map((filter) => (
          <Button
            key={filter.value}
            type="button"
            variant="ghost"
            aria-pressed={contentType === filter.value}
            onClick={() => changeFilter(filter.value)}
            className={cn(
              "h-auto min-w-0 rounded-md py-2.5 text-xs sm:text-sm",
              contentType === filter.value
                ? "bg-background text-foreground shadow-sm hover:bg-background"
                : "text-muted-foreground",
            )}
          >
            {filter.label}
          </Button>
        ))}
      </div>

      <div className="flex min-h-5 flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span aria-live="polite">
          {results.isPending
            ? "Searching..."
            : items
              ? `${items.length} ${items.length === 1 ? "result" : "results"} on this page`
              : "Search unavailable"}
        </span>
        {results.isFetching && !results.isPending && (
          <span className="flex items-center gap-1.5">
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            Refreshing
          </span>
        )}
      </div>

      <div aria-busy={results.isFetching}>
        {results.isError && items && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border px-4 py-3 text-sm text-muted-foreground" role="status">
            Could not refresh search results.
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="gap-2"
              onClick={() => void results.refetch()}
              disabled={results.isFetching}
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Try again
            </Button>
          </div>
        )}

        {results.isPending ? (
          <SearchSkeleton />
        ) : results.isError && !items ? (
          <Card className="rounded-xl">
            <CardContent className="flex flex-col items-center gap-3 px-6 py-12 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                <Search className="h-6 w-6" aria-hidden="true" />
              </div>
              <h2 className="font-semibold">Unable to load search results</h2>
              <p className="text-sm text-muted-foreground">Please try again.</p>
              <Button
                type="button"
                variant="outline"
                className="gap-2"
                onClick={() => void results.refetch()}
                disabled={results.isFetching}
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Try again
              </Button>
            </CardContent>
          </Card>
        ) : !items?.length ? (
          <Card className="rounded-xl">
            <CardContent className="flex flex-col items-center gap-3 px-6 py-14 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                {tag ? <Hash className="h-7 w-7" aria-hidden="true" /> : <Search className="h-7 w-7" aria-hidden="true" />}
              </div>
              <h2 className="text-base font-semibold">No results found</h2>
              <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
                {contentType !== "all"
                  ? "There are no matching results in this category. Try searching all content."
                  : tag
                    ? "No content with this tag was found. Try another technology tag."
                    : "Try a different keyword, a shorter phrase or a technology tag."}
              </p>
              {contentType !== "all" && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => changeFilter("all")}
                >
                  Search all content
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3 sm:space-y-4">
            {items.map((result) => (
              <SearchResultCard
                key={`${result.targetType}:${result.targetId}`}
                result={result}
                query={query}
              />
            ))}
          </div>
        )}
      </div>

      {(cursors.length > 0 || nextCursor) && (
        <nav aria-label="Search result pages" className="flex items-center justify-between gap-2 border-t pt-4">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!cursors.length || results.isFetching}
            onClick={previousPage}
            className="gap-1"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            Previous
          </Button>

          <span className="text-xs tabular-nums text-muted-foreground">
            Page {cursors.length + 1}
          </span>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!nextCursor || results.isFetching}
            onClick={nextPage}
            className="gap-1"
          >
            Next
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </nav>
      )}
    </section>
  );
}
