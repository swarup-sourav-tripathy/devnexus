"use client";

import { useState } from "react";
import Link from "next/link";

import {
  Search,
  Loader2,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import { useSearch } from "@/hooks/queries/useSearch";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

import {
  Tabs,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";

import type {
  SearchParams,
  SearchResult,
} from "@/types/api";

type ContentFilter = NonNullable<
  SearchParams["contentType"]
>;

const contentLabels = {
  doubt: "Doubt",
  discussion: "Discussion",
  suggestion: "Suggestion",
} as const;

function SearchResultCard({
  result,
}: {
  result: SearchResult;
}) {
  const href =
    result.targetType === "question"
      ? `/questions/${result.targetId}${
          result.matchedAnswerId
            ? `#answer-${result.matchedAnswerId}`
            : ""
        }`
      : `/posts/${result.targetId}`;

  return (
    <Card className="transition-colors hover:border-primary/40">
      <CardContent className="space-y-3 p-5">
        <Badge variant="secondary">
          {contentLabels[result.contentType]}
        </Badge>

        <Link
          href={href}
          className="block text-lg font-semibold
            tracking-tight hover:text-primary"
        >
          {result.title}
        </Link>

        <p className="line-clamp-3 text-sm leading-relaxed
          text-muted-foreground">
          {result.excerpt}
        </p>

        <div className="flex flex-wrap items-center gap-2">
          {result.tags.map((tag) => (
            <Badge key={tag} variant="outline">
              {tag}
            </Badge>
          ))}
        </div>

        <Link
          href={href}
          className="inline-flex items-center gap-2
            text-sm font-medium text-primary hover:underline"
        >
          View {result.contentType}
          <ArrowRight className="h-4 w-4" />
        </Link>
      </CardContent>
    </Card>
  );
}

export default function SearchResults({
  query,
}: {
  query: string;
}) {
  const [contentType, setContentType] =
    useState<ContentFilter>("all");

  const [cursors, setCursors] =
    useState<string[]>([]);

  const cursor = cursors[cursors.length - 1];

  const results = useSearch({
    q: query,
    mode: "keyword",
    contentType,
    limit: 20,
    ...(cursor ? { cursor } : {}),
  });

  function changeFilter(value: string) {
    setContentType(value as ContentFilter);
    setCursors([]);
  }

  return (
    <section className="mx-auto max-w-5xl space-y-6
      px-4 py-8 sm:px-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Search results
        </h1>

        <p className="mt-2 break-words text-muted-foreground">
          Results for &quot;{query}&quot;
        </p>
      </div>

      <Tabs
        value={contentType}
        onValueChange={changeFilter}
      >
        <TabsList className="h-auto flex-wrap">
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="doubt">Doubts</TabsTrigger>
          <TabsTrigger value="discussion">
            Discussions
          </TabsTrigger>
          <TabsTrigger value="suggestion">
            Suggestions
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {results.isPending ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : results.isError ? (
        <Card>
          <CardContent className="space-y-4 p-8 text-center">
            <p className="text-muted-foreground">
              Unable to load search results.
            </p>

            <Button
              variant="outline"
              onClick={() => void results.refetch()}
            >
              Try again
            </Button>
          </CardContent>
        </Card>
      ) : !results.data?.items.length ? (
        <Card>
          <CardContent className="flex flex-col items-center
            gap-3 p-10 text-center">
            <Search className="h-8 w-8 text-muted-foreground" />

            <h2 className="font-semibold">
              No results found
            </h2>

            <p className="text-sm text-muted-foreground">
              Try a different keyword or content category.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {results.data.items.map((result) => (
            <SearchResultCard
              key={`${result.targetType}:${result.targetId}`}
              result={result}
            />
          ))}
        </div>
      )}

      {(cursors.length > 0 || results.data?.nextCursor) && (
        <div className="flex items-center justify-between">
          <Button
            variant="outline"
            disabled={!cursors.length || results.isFetching}
            onClick={() =>
              setCursors((previous) => previous.slice(0, -1))
            }
          >
            <ChevronLeft className="mr-2 h-4 w-4" />
            Previous
          </Button>

          <Button
            variant="outline"
            disabled={
              !results.data?.nextCursor ||
              results.isFetching
            }
            onClick={() => {
              const next = results.data?.nextCursor;

              if (next) {
                setCursors((previous) => [...previous, next]);
              }
            }}
          >
            Next
            <ChevronRight className="ml-2 h-4 w-4" />
          </Button>
        </div>
      )}
    </section>
  );
}
