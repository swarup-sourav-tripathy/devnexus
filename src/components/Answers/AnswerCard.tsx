"use client";

import {
  useRef,
  useState,
} from "react";

import Link from "next/link";

import {
  ArrowBigUp,
  ArrowBigDown,
  CheckCircle2,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  Trash2,
  Loader2,
} from "lucide-react";

import {
  useUpdateAnswer,
  useDeleteAnswer,
  useAcceptAnswer,
  useVoteAnswer,
} from "@/hooks/mutations/useAnswerMutations";

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";

import {
  Card,
  CardContent,
} from "@/components/ui/card";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";

import RichTextViewer from "@/components/Text-Editor/RichTextViewer";
import RelativeTime from "@/components/Utils/RelativeTime";

import {
  plainTextToDocument,
} from "@/lib/rich-text";

import { ApiError } from "@/lib/api-client";
import { cn } from "@/lib/utils";

import { getInitials } from "@/helper/getInitials";

import type { Answer } from "@/types/api";

import AnswerForm from "./AnswerForm";

interface AnswerCardProps {
  answer: Answer;
  viewerId: string;
  questionAuthorId: string;
}

export default function AnswerCard({
  answer,
  viewerId,
  questionAuthorId,
}: AnswerCardProps) {
  const { toast } = useToast();

  const update = useUpdateAnswer();
  const remove = useDeleteAnswer();
  const accept = useAcceptAnswer();
  const vote = useVoteAnswer();

  const [editing, setEditing] =
    useState(false);

  const [deleteOpen, setDeleteOpen] =
    useState(false);

  const actionLock = useRef(false);

  const isOwnAnswer =
    viewerId === answer.authorId;

  const isQuestionOwner =
    viewerId === questionAuthorId;

  const pending =
    update.isPending ||
    remove.isPending ||
    accept.isPending ||
    vote.isPending;

  async function runAction(
    action: () => Promise<unknown>,
  ) {
    if (actionLock.current || pending) {
      return;
    }

    actionLock.current = true;

    try {
      await action();
    } catch (error) {
      toast({
        variant: "destructive",

        title: "Unable to complete action",

        description:
          error instanceof ApiError &&
          error.status >= 400 &&
          error.status < 500
            ? error.message
            : "Please try again.",
      });
    } finally {
      actionLock.current = false;
    }
  }

  function handleVote(value: -1 | 1) {
    const nextVote =
      answer.viewerVote === value
        ? 0
        : value;

    if (
      isOwnAnswer &&
      nextVote !== 0
    ) {
      toast({
        title:
          "You cannot vote on your own answer.",
      });

      return;
    }

    void runAction(() =>
      vote.mutateAsync({
        id: answer.id,
        vote: nextVote,
      }),
    );
  }

  function handleAccept() {
    if (!isQuestionOwner) return;

    void runAction(async () => {
      await accept.mutateAsync({
        id: answer.id,
        accepted: !answer.accepted,
      });

      toast({
        title: answer.accepted
          ? "Answer unaccepted"
          : "Answer accepted",
      });
    });
  }

  function handleDelete() {
    if (!isOwnAnswer) return;

    void runAction(async () => {
      await remove.mutateAsync(
        answer.id,
      );

      setDeleteOpen(false);

      toast({
        title: "Answer deleted",
      });
    });
  }

  return (
    <>
      <Card
        id={`answer-${answer.id}`}
        className={cn(
          "scroll-mt-24 overflow-hidden rounded-xl",
          answer.accepted &&
            "border-emerald-500/40 border-l-4 border-l-emerald-500",
        )}
      >
        <CardContent className="space-y-4 p-4 sm:p-5">
          {answer.accepted && (
            <div
              className="flex items-center gap-2
                rounded-lg bg-emerald-500/10
                px-3 py-2 text-xs font-semibold
                text-emerald-700 dark:text-emerald-400"
            >
              <CheckCircle2 className="h-4 w-4" />

              Accepted answer
            </div>
          )}

          <div className="flex items-start justify-between gap-3">
            <Link
              href={`/users/${answer.authorId}`}
              className="flex min-w-0 items-center gap-3"
            >
              <Avatar className="h-10 w-10">
                {answer.author.avatarUrl && (
                  <AvatarImage
                    src={answer.author.avatarUrl}
                    alt={answer.author.displayName}
                  />
                )}

                <AvatarFallback className="bg-primary/10 text-primary">
                  {getInitials(
                    answer.author.displayName,
                    answer.author.username,
                  )}
                </AvatarFallback>
              </Avatar>

              <div className="min-w-0">
                <p className="truncate text-sm font-semibold hover:text-primary">
                  {answer.author.displayName}
                </p>

                <p className="text-xs text-muted-foreground">
                  @{answer.author.username}
                </p>

                <RelativeTime
                  date={answer.createdAt}
                  className="text-xs text-muted-foreground"
                />
              </div>
            </Link>

            {isOwnAnswer && !editing && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={pending}
                    aria-label="Answer options"
                  >
                    <MoreHorizontal className="h-5 w-5" />
                  </Button>
                </DropdownMenuTrigger>

                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    onSelect={() =>
                      setEditing(true)
                    }
                  >
                    <Pencil className="mr-2 h-4 w-4" />

                    Edit answer
                  </DropdownMenuItem>

                  <DropdownMenuItem
                    className="text-destructive focus:text-destructive"
                    onSelect={() =>
                      setDeleteOpen(true)
                    }
                  >
                    <Trash2 className="mr-2 h-4 w-4" />

                    Delete answer
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>

          {editing ? (
            <AnswerForm
              initialValue={{
                text: answer.content,

                document:
                  answer.contentDocument ??
                  plainTextToDocument(
                    answer.content,
                  ),
              }}
              submitLabel="Save changes"
              onCancel={() =>
                setEditing(false)
              }
              onSubmit={async (input) => {
                await update.mutateAsync({
                  id: answer.id,
                  ...input,
                });

                setEditing(false);

                toast({
                  title: "Answer updated",
                });
              }}
            />
          ) : (
            <RichTextViewer
              document={answer.contentDocument}
              text={answer.content}
              className="devnexus-reading"
            />
          )}

          <div
            className="flex flex-wrap items-center
              justify-between gap-3 border-t pt-3"
          >
            <div className="flex flex-wrap items-center gap-3">
              <div
                className="flex items-center gap-0.5
                  rounded-lg border bg-muted/30 p-0.5"
              >
                <Button
                  variant="ghost"
                  size="icon"
                  disabled={pending || editing}
                  aria-label="Upvote answer"
                  aria-pressed={
                    answer.viewerVote === 1
                  }
                  onClick={() => handleVote(1)}
                  className={cn(
                    "h-8 w-8 rounded-md motion-safe:transition-transform motion-safe:active:scale-90",
                    answer.viewerVote === 1 &&
                      "bg-primary/10 text-primary",
                  )}
                >
                  <ArrowBigUp className="h-5 w-5" />
                </Button>

                <span className="min-w-5 text-center text-sm font-medium tabular-nums">
                  {answer.votes}
                </span>

                <Button
                  variant="ghost"
                  size="icon"
                  disabled={pending || editing}
                  aria-label="Downvote answer"
                  aria-pressed={
                    answer.viewerVote === -1
                  }
                  onClick={() => handleVote(-1)}
                  className={cn(
                    "h-8 w-8 rounded-md motion-safe:transition-transform motion-safe:active:scale-90",

                    answer.viewerVote === -1 &&
                      "bg-destructive/10 text-destructive",
                  )}
                >
                  <ArrowBigDown className="h-5 w-5" />
                </Button>
              </div>

              <Button
                variant="ghost"
                size="sm"
                className="gap-2"
                asChild
              >
                <Link
                  href={`/questions/${answer.questionId}?comments=answer&answer=${answer.id}#answer-${answer.id}`}
                  scroll={false}
                  aria-label="View answer comments"
                >
                  <MessageCircle className="h-4 w-4" />

                  {answer.commentCount}
                </Link>
              </Button>
            </div>

            {isQuestionOwner && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={pending || editing}
                onClick={handleAccept}
                className={cn(
                  "gap-2",

                  answer.accepted &&
                    "text-emerald-600 dark:text-emerald-400",
                )}
              >
                {accept.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}

                {answer.accepted
                  ? "Unaccept answer"
                  : "Accept answer"}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      <AlertDialog
        open={deleteOpen}
        onOpenChange={(open) => {
          if (!remove.isPending) {
            setDeleteOpen(open);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete this answer?
            </AlertDialogTitle>

            <AlertDialogDescription>
              Your answer and its associated
              comments will be permanently
              deleted. This action cannot
              be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel
              disabled={remove.isPending}
            >
              Cancel
            </AlertDialogCancel>

            <AlertDialogAction
              disabled={remove.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={(event) => {
                event.preventDefault();

                handleDelete();
              }}
            >
              {remove.isPending
                ? "Deleting..."
                : "Delete answer"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
