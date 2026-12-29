"use client";

import { Suspense } from "react";

import Link from "next/link";

import {
  ArrowLeft,
  FileQuestion,
} from "lucide-react";

import { useQuestion } from "@/hooks/queries/useQuestions";
import { usePost } from "@/hooks/queries/usePosts";
import { useProfile } from "@/hooks/queries/useProfile";
import {
  useRecordContentView,
} from "@/hooks/mutations/useRecordContentView";

import { ApiError } from "@/lib/api-client";

import type { FeedItem } from "@/types/api";

import FeedCard from "@/components/Feed/FeedCard";
import AnswersSection from "@/components/Answers/AnswersSection";
import ContentCommentsLayout from "@/components/Comments/ContentCommentsLayout";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
} from "@/components/ui/card";

type ContentQuery =
  | ReturnType<typeof useQuestion>
  | ReturnType<typeof usePost>;

function DetailSkeleton() {
  return (
    <Card className="mx-auto w-full max-w-4xl">
      <CardContent
        className="motion-safe:animate-pulse space-y-6 p-5 sm:p-8"
        aria-label="Loading content"
        aria-busy="true"
      >
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-full bg-muted" />

          <div className="space-y-2">
            <div className="h-4 w-32 rounded bg-muted" />
            <div className="h-3 w-24 rounded bg-muted" />
          </div>
        </div>

        <div className="h-8 w-3/4 rounded bg-muted" />

        <div className="space-y-3">
          <div className="h-4 w-full rounded bg-muted" />
          <div className="h-4 w-full rounded bg-muted" />
          <div className="h-4 w-2/3 rounded bg-muted" />
        </div>

        <div className="h-32 rounded-lg bg-muted" />
      </CardContent>
    </Card>
  );
}

function DetailError({
  notFound = false,
  onRetry,
}: {
  notFound?: boolean;
  onRetry?: () => void;
}) {
  return (
    <Card className="mx-auto w-full max-w-4xl">
      <CardContent
        className="flex flex-col items-center
          gap-4 p-10 text-center"
      >
        <FileQuestion className="h-10 w-10 text-muted-foreground" />

        <h2 className="text-lg font-semibold">
          {notFound
            ? "Content not found"
            : "Unable to load content"}
        </h2>

        <p className="max-w-sm text-sm text-muted-foreground">
          {notFound
            ? "This content may have been removed or is no longer available."
            : "Something went wrong. Please try again."}
        </p>

        {notFound ? (
          <Button asChild variant="outline">
            <Link href="/home">
              Return to community
            </Link>
          </Button>
        ) : (
          <Button
            variant="outline"
            onClick={onRetry}
          >
            Try again
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

function DetailView({
  query,
}: {
  query: ContentQuery;
}) {
  const data = query.data;

  const authorQuery = useProfile(
    data?.authorId ?? "",
  );

  useRecordContentView(
    {
      targetType:
        data?.contentType === "doubt"
          ? "question"
          : "post",

      targetId: data?.id ?? "",
    },
    Boolean(
      data &&
      authorQuery.data &&
      !query.isError
    ),
  );

  if (
    query.error instanceof ApiError &&
    query.error.status === 404
  ) {
    return <DetailError notFound />;
  }

  if (!data) {
    if (query.isError) {
      return (
        <DetailError
          onRetry={() => void query.refetch()}
        />
      );
    }

    return <DetailSkeleton />;
  }

  const profile = authorQuery.data;

  if (!profile) {
    if (authorQuery.isError) {
      return (
        <DetailError
          onRetry={() =>
            void authorQuery.refetch()
          }
        />
      );
    }

    return <DetailSkeleton />;
  }

  const author = {
    id: profile.id,
    username: profile.username,
    displayName: profile.displayName,
    avatarUrl: profile.avatarUrl,
  };

  const item: FeedItem =
    data.contentType === "doubt"
      ? {
          id: `question_${data.id}`,
          targetType: "question",
          targetId: data.id,
          contentType: "doubt",
          createdAt: data.createdAt,
          author,
          repost: null,
          data,
        }
      : {
          id: `post_${data.id}`,
          targetType: "post",
          targetId: data.id,
          contentType: data.category,
          createdAt: data.createdAt,
          author,
          repost: null,
          data,
        };

  return (
    <Suspense fallback={<DetailSkeleton />}>
      <ContentCommentsLayout content={data}>
        <FeedCard
          item={item}
          variant="detail"
        />

        {data.contentType === "doubt" && (
          <AnswersSection
            key={data.id}
            question={data}
          />
        )}
      </ContentCommentsLayout>
    </Suspense>
  );
}

function QuestionDetail({
  id,
}: {
  id: string;
}) {
  const query = useQuestion(id);

  return <DetailView query={query} />;
}

function PostDetail({
  id,
}: {
  id: string;
}) {
  const query = usePost(id);

  return <DetailView query={query} />;
}

export default function ContentDetail({
  id,
  targetType,
}: {
  id: string;
  targetType: "question" | "post";
}) {
  return (
    <section
      className="mx-auto w-full max-w-[88rem]
        space-y-5 px-4 py-6 sm:px-6"
    >
      <Button
        variant="ghost"
        className="gap-2 text-muted-foreground"
        asChild
      >
        <Link href="/home">
          <ArrowLeft className="h-4 w-4" />
          Back to community
        </Link>
      </Button>

      {targetType === "question" ? (
        <QuestionDetail id={id} />
      ) : (
        <PostDetail id={id} />
      )}
    </section>
  );
}
