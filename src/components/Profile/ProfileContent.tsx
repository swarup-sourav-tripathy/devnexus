"use client";

import { useState } from "react";

import Link from "next/link";

import { useInfiniteQuery } from "@tanstack/react-query";

import {
  Loader2,
  FileText,
  SquarePen,
} from "lucide-react";

import { useAccountScope } from "@/hooks/query-helpers";

import {
  getQuestions,
} from "@/services/question.service";

import {
  getPosts,
} from "@/services/post.service";

import type {
  FeedItem,
  Profile,
  Question,
  Post,
  Page,
} from "@/types/api";

import type { ContentType } from "@/types/content";

import FeedCard from "@/components/Feed/FeedCard";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from "@/components/ui/tabs";

export default function ProfileContent({
  profile,
  showCreateAction = true,
}: {
  profile: Profile;
  showCreateAction?: boolean;
}) {
  const [contentType, setContentType] =
    useState<ContentType>("doubt");

  const { user, isReady, scope } =
    useAccountScope();

  const query = useInfiniteQuery({
    queryKey: [
      ...scope,
      contentType === "doubt"
        ? "questions"
        : "posts",
      "by-author",
      profile.id,
      contentType,
    ],

    initialPageParam:
      undefined as string | undefined,

    queryFn: async ({
      pageParam,
      signal,
    }): Promise<Page<Question | Post>> => {
      const filters = {
        authorId: profile.id,
        cursor: pageParam,
        limit: 10,
        sort: "newest" as const,
      };

      if (contentType === "doubt") {
        return getQuestions(
          filters,
          signal,
        );
      }

      return getPosts(
        {
          ...filters,
          category: contentType,
        },
        signal,
      );
    },

    getNextPageParam: (page) =>
      page.nextCursor ?? undefined,

    enabled: isReady && Boolean(user),
  });

  const contents = [
    ...new Map(
      (query.data?.pages ?? [])
        .flatMap((page) => page.items)
        .map((content) => [
          content.id,
          content,
        ]),
    ).values(),
  ];

  const items: FeedItem[] = contents.map(
    (content): FeedItem =>
      content.contentType === "doubt"
        ? {
            id: `question_${content.id}`,
            targetType: "question",
            targetId: content.id,
            contentType: "doubt",
            createdAt: content.createdAt,
            author: profile,
            repost: null,
            data: content,
          }
        : {
            id: `post_${content.id}`,
            targetType: "post",
            targetId: content.id,
            contentType: content.category,
            createdAt: content.createdAt,
            author: profile,
            repost: null,
            data: content,
          },
  );

  return (
    <section
      id="content"
      className="min-w-0 space-y-4 scroll-mt-24"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold tracking-tight">
          Published content
        </h2>

        {showCreateAction && user?.id === profile.id && (
          <Button asChild size="sm" variant="outline" className="gap-2">
            <Link href="/create">
              <SquarePen className="h-4 w-4" />
              Create content
            </Link>
          </Button>
        )}
      </div>

      <Tabs
        value={contentType}
        onValueChange={(value) => {
          if (
            value === "doubt" ||
            value === "discussion" ||
            value === "suggestion"
          ) {
            setContentType(value);
          }
        }}
      >
        <TabsList className="grid h-11 w-full grid-cols-3">
          <TabsTrigger value="doubt" className="px-1.5 text-xs sm:text-sm">
            Doubts
          </TabsTrigger>

          <TabsTrigger value="discussion" className="px-1.5 text-xs sm:text-sm">
            Discussions
          </TabsTrigger>

          <TabsTrigger value="suggestion" className="px-1.5 text-xs sm:text-sm">
            Suggestions
          </TabsTrigger>
        </TabsList>

        <TabsContent
          key={contentType}
          value={contentType}
          className="mt-4 space-y-4 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-200"
        >
          {query.isPending ? (
            <Card aria-busy="true" aria-label="Loading published content">
              <CardContent className="space-y-4 p-5 motion-safe:animate-pulse">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-muted" />

                  <div className="space-y-2">
                    <div className="h-4 w-28 rounded bg-muted" />
                    <div className="h-3 w-20 rounded bg-muted" />
                  </div>
                </div>

                <div className="h-5 w-3/4 rounded bg-muted" />
                <div className="h-4 w-full rounded bg-muted" />
                <div className="h-4 w-2/3 rounded bg-muted" />
              </CardContent>
            </Card>
          ) : query.isError && !query.data ? (
            <Card>
              <CardContent className="space-y-3 p-8 text-center">
                <p className="text-sm text-muted-foreground">
                  Unable to load content.
                </p>

                <Button
                  variant="outline"
                  onClick={() => void query.refetch()}
                >
                  Try again
                </Button>
              </CardContent>
            </Card>
          ) : !items.length ? (
            <Card>
              <CardContent className="flex flex-col items-center gap-3 p-8 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                  <FileText className="h-6 w-6 text-primary" />
                </div>

                <p className="font-medium">
                  {contentType === "doubt"
                    ? "No doubts yet"
                    : contentType === "discussion"
                      ? "No discussions yet"
                      : "No suggestions yet"}
                </p>

                {user?.id === profile.id && (
                  <Button asChild variant="outline" size="sm">
                    <Link href="/create">
                      Publish something
                    </Link>
                  </Button>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {items.map((item) => (
                <FeedCard
                  key={item.id}
                  item={item}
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
        </TabsContent>
      </Tabs>
    </section>
  );
}
