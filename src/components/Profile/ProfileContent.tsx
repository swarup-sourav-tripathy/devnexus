"use client";

import { useState } from "react";

import { useInfiniteQuery } from "@tanstack/react-query";

import {
  Loader2,
  FileText,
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
} from "@/components/ui/tabs";

export default function ProfileContent({
  profile,
}: {
  profile: Profile;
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
      className="space-y-4 scroll-mt-24"
    >
      <h2 className="text-lg font-semibold">
        Published content
      </h2>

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
        <TabsList className="grid w-full grid-cols-3">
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
        <div className="flex justify-center p-10">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : query.isError && !query.data ? (
        <Card>
          <CardContent className="space-y-3 p-8 text-center">
            <p>Unable to load content.</p>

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
          <CardContent
            className="
              flex flex-col items-center gap-3
              p-10 text-center
            "
          >
            <FileText className="h-8 w-8 text-muted-foreground" />

            <p className="font-medium">
              No content published yet
            </p>

            <p className="text-sm text-muted-foreground">
              No published content in this category.
            </p>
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
    </section>
  );
}
