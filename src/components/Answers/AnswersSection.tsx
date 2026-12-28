"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { useSearchParams } from "next/navigation";

import {
  Loader2,
  MessageSquare,
} from "lucide-react";

import { useAuth } from "@/providers/auth-provider";

import {
  useInfiniteAnswers,
  useAnswerById,
} from "@/hooks/queries/useAnswer";

import { idSchema } from "@/validation/common.validation";

import { Button } from "@/components/ui/button";

import {
  Card,
  CardContent,
} from "@/components/ui/card";

import type { Question } from "@/types/api";

import AnswerCard from "./AnswerCard";
import AnswerComposer from "./AnswerComposer";

export default function AnswersSection({
  question,
}: {
  question: Question;
}) {
  const { user, isReady } = useAuth();

  const searchParams = useSearchParams();

  const [hash, setHash] = useState("");

  const lastScrolled =
    useRef<string | null>(null);

  const query = useInfiniteAnswers(
    question.id,
    10,
  );

  const items = useMemo(
    () =>
      [
        ...new Map(
          (query.data?.pages ?? [])
            .flatMap((page) => page.items)
            .map((answer) => [
              answer.id,
              answer,
            ]),
        ).values(),
      ],
    [query.data],
  );

  useEffect(() => {
    function syncHash() {
      setHash(window.location.hash);
    }

    syncHash();

    window.addEventListener(
      "hashchange",
      syncHash,
    );

    window.addEventListener(
      "popstate",
      syncHash,
    );

    return () => {
      window.removeEventListener(
        "hashchange",
        syncHash,
      );

      window.removeEventListener(
        "popstate",
        syncHash,
      );
    };
  }, [searchParams]);

  const requestedId =
    searchParams.get("answer") ??
    (
      hash.startsWith("#answer-")
        ? hash.slice("#answer-".length)
        : null
    );

  const parsedId =
    idSchema.safeParse(requestedId);

  const focusedId = parsedId.success
    ? parsedId.data.toLowerCase()
    : "";

  const isFocusLoaded = items.some(
    (answer) =>
      answer.id === focusedId,
  );

  const needsLinkedAnswer =
    Boolean(focusedId) &&
    Boolean(query.data) &&
    !isFocusLoaded;

  const focusedQuery = useAnswerById(
    focusedId,
    needsLinkedAnswer,
  );

  const linkedAnswer =
    needsLinkedAnswer &&
    focusedQuery.data?.questionId ===
      question.id
      ? focusedQuery.data
      : undefined;

  const scrollTarget = focusedId
    ? `answer-${focusedId}`
    : hash === "#answers"
      ? "answers"
      : null;

  useEffect(() => {
    if (!scrollTarget) {
      lastScrolled.current = null;
      return;
    }

    if (
      lastScrolled.current ===
      scrollTarget
    ) {
      return;
    }

    const element =
      document.getElementById(
        scrollTarget,
      );

    if (!element) return;

    lastScrolled.current = scrollTarget;

    element.scrollIntoView({
      block: "start",
    });
  }, [
    scrollTarget,
    items,
    linkedAnswer,
  ]);

  if (!isReady || !user) {
    return null;
  }

  return (
    <section
      id="answers"
      className="scroll-mt-24 space-y-5"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">
          {question.answerCount}{" "}
          {question.answerCount === 1
            ? "Answer"
            : "Answers"}
        </h2>

        <Button
          variant="outline"
          size="sm"
          asChild
        >
          <a href="#write-answer">
            Write an answer
          </a>
        </Button>
      </div>

      {query.isPending ? (
        <div
          className="flex justify-center p-10"
        >
          <Loader2
            aria-label="Loading answers"
            className="h-6 w-6 animate-spin text-muted-foreground"
          />
        </div>
      ) : query.isError && !query.data ? (
        <Card>
          <CardContent className="space-y-3 p-8 text-center">
            <p className="text-sm text-muted-foreground">
              Unable to load answers.
            </p>

            <Button
              variant="outline"
              onClick={() =>
                void query.refetch()
              }
            >
              Try again
            </Button>
          </CardContent>
        </Card>
      ) : !items.length ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 p-8 text-center">
            <MessageSquare className="h-8 w-8 text-muted-foreground" />

            <h3 className="font-medium">
              No answers yet
            </h3>

            <p className="text-sm text-muted-foreground">
              Be the first to share
              a solution.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {items.map((answer) => (
            <AnswerCard
              key={`${user.id}:${answer.id}`}
              answer={answer}
              viewerId={user.id}
              questionAuthorId={
                question.authorId
              }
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
            className="gap-2"
          >
            {query.isFetchingNextPage ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />

                Loading...
              </>
            ) : query.isFetchNextPageError ? (
              "Retry loading answers"
            ) : (
              "Load more answers"
            )}
          </Button>
        </div>
      )}

      {needsLinkedAnswer && (
        <div className="space-y-3">
          <h3 className="text-sm font-medium text-muted-foreground">
            Linked answer
          </h3>

          {focusedQuery.isPending ? (
            <div className="flex justify-center p-6">
              <Loader2 className="h-5 w-5 animate-spin" />
            </div>
          ) : linkedAnswer ? (
            <AnswerCard
              key={`${user.id}:${linkedAnswer.id}`}
              answer={linkedAnswer}
              viewerId={user.id}
              questionAuthorId={
                question.authorId
              }
            />
          ) : (
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">
                The linked answer could
                not be loaded.
              </p>

              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  void focusedQuery.refetch()
                }
              >
                Try again
              </Button>
            </div>
          )}
        </div>
      )}

      <AnswerComposer
        key={`${user.id}:${question.id}`}
        userId={user.id}
        questionId={question.id}
      />
    </section>
  );
}
