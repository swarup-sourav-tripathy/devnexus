"use client";

import {
  useRef,
  useState,
} from "react";

import Link from "next/link";

import {
  ArrowBigUp,
  ChevronDown,
  ChevronUp,
  Loader2,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  Pin,
  PinOff,
  Trash2,
} from "lucide-react";

import {
  useCreateComment,
  useUpdateComment,
  useDeleteComment,
  usePinComment,
  useVoteComment,
} from "@/hooks/mutations/useCommentMutations";

import {
  useInfiniteComments,
} from "@/hooks/queries/useComments";

import { useAuth } from "@/providers/auth-provider";

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";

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

import { ApiError } from "@/lib/api-client";
import { cn } from "@/lib/utils";

import { getInitials } from "@/helper/getInitials";
import RelativeTime from "@/components/Utils/RelativeTime";

import type {
  Comment,
  CommentTarget,
} from "@/types/api";

import CommentForm from "./CommentForm";

interface ThreadProps {
  target: CommentTarget;
  ownerId: string;
}

interface ListProps extends ThreadProps {
  viewerId: string;

  parentCommentId?: string | null;

  depth?: number;
}

interface ItemProps extends ThreadProps {
  comment: Comment;
  viewerId: string;
  depth: number;
}

function CommentItem({
  comment,
  target,
  viewerId,
  ownerId,
  depth,
}: ItemProps) {
  const { toast } = useToast();

  const create = useCreateComment();
  const update = useUpdateComment();
  const remove = useDeleteComment();
  const pin = usePinComment();
  const vote = useVoteComment();

  const [editing, setEditing] =
    useState(false);

  const [replying, setReplying] =
    useState(false);

  const [showReplies, setShowReplies] =
    useState(false);

  const [deleteOpen, setDeleteOpen] =
    useState(false);

  const actionLock = useRef(false);

  const isOwnComment =
    comment.authorId === viewerId;

  const isContentOwner =
    viewerId === ownerId;

  const canPin =
    isContentOwner &&
    comment.parentCommentId === null;

  const pending =
    create.isPending ||
    update.isPending ||
    remove.isPending ||
    pin.isPending ||
    vote.isPending;

  async function runAction(
    action: () => Promise<unknown>,
  ) {
    if (
      pending ||
      actionLock.current
    ) {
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

  function handleVote() {
    const nextVote =
      comment.viewerVote === 1 ? 0 : 1;

    if (
      isOwnComment &&
      nextVote === 1
    ) {
      toast({
        title: "You cannot upvote your own comment.",
      });

      return;
    }

    void runAction(() =>
      vote.mutateAsync({
        id: comment.id,
        vote: nextVote,
      }),
    );
  }

  function handlePin() {
    if (!canPin) return;

    const pinned =
      comment.pinSlot === null;

    void runAction(async () => {
      await pin.mutateAsync({
        id: comment.id,
        pinned,
      });

      toast({
        title: pinned
          ? "Comment pinned"
          : "Comment unpinned",
      });
    });
  }

  return (
    <>
      <article
        id={`comment-${comment.id}`}
        className={cn(
          "min-w-0 space-y-2 rounded-lg",

          depth === 0
            ? "border border-border/60 bg-background/40 p-3"
            : "py-2",

          comment.pinSlot !== null &&
            "border-primary/30 bg-primary/5",
        )}
      >
        {comment.pinSlot !== null && (
          <div className="flex items-center gap-1.5 text-xs font-medium text-primary">
            <Pin className="h-3.5 w-3.5" />

            {comment.pinSlot === "author"
              ? "Pinned author comment"
              : "Pinned by author"}
          </div>
        )}

        <div className="flex items-start justify-between gap-2">
          <Link
            href={`/users/${comment.authorId}`}
            className="flex min-w-0 items-center gap-2"
          >
            <Avatar className="h-8 w-8 shrink-0">
              {comment.author.avatarUrl && (
                <AvatarImage
                  src={comment.author.avatarUrl}
                  alt={comment.author.displayName}
                />
              )}

              <AvatarFallback className="bg-primary/10 text-xs text-primary">
                {getInitials(
                  comment.author.displayName,
                  comment.author.username,
                )}
              </AvatarFallback>
            </Avatar>

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">
                {comment.author.displayName}
              </p>

              <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                <RelativeTime date={comment.createdAt} />

                {comment.authorId === ownerId && (
                  <span
                    className="rounded-sm bg-primary/10
                      px-1.5 py-0.5 text-[10px]
                      font-medium text-primary"
                  >
                    Author
                  </span>
                )}
              </div>
            </div>
          </Link>

          {(isOwnComment || canPin) &&
            !editing && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 shrink-0"
                    disabled={pending}
                    aria-label="Comment options"
                  >
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>

                <DropdownMenuContent align="end">
                  {canPin && (
                    <DropdownMenuItem
                      onSelect={handlePin}
                    >
                      {comment.pinSlot ? (
                        <PinOff className="mr-2 h-4 w-4" />
                      ) : (
                        <Pin className="mr-2 h-4 w-4" />
                      )}

                      {comment.pinSlot
                        ? "Unpin comment"
                        : "Pin comment"}
                    </DropdownMenuItem>
                  )}

                  {isOwnComment && (
                    <>
                      <DropdownMenuItem
                        onSelect={() =>
                          setEditing(true)
                        }
                      >
                        <Pencil className="mr-2 h-4 w-4" />
                        Edit
                      </DropdownMenuItem>

                      <DropdownMenuItem
                        className="text-destructive"
                        onSelect={() =>
                          setDeleteOpen(true)
                        }
                      >
                        <Trash2 className="mr-2 h-4 w-4" />
                        Delete
                      </DropdownMenuItem>
                    </>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
        </div>

        {editing ? (
          <CommentForm
            initialValue={comment.content}
            submitLabel="Save"
            onCancel={() =>
              setEditing(false)
            }
            onSubmit={async (content) => {
              await update.mutateAsync({
                id: comment.id,
                content,
              });

              setEditing(false);
            }}
          />
        ) : (
          <p
            className="whitespace-pre-wrap text-sm
              leading-relaxed [overflow-wrap:anywhere]"
          >
            {comment.content}
          </p>
        )}

        {!editing && (
          <div className="flex flex-wrap items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              disabled={pending}
              aria-label="Upvote comment"
              aria-pressed={
                comment.viewerVote === 1
              }
              onClick={handleVote}
              className={cn(
                "h-8 gap-1 px-2",

                comment.viewerVote === 1 &&
                  "bg-primary/10 text-primary",
              )}
            >
              <ArrowBigUp className="h-4 w-4" />

              {comment.votes}
            </Button>

            <Button
              variant="ghost"
              size="sm"
              disabled={pending}
              onClick={() =>
                setReplying((value) => !value)
              }
              className="h-8 gap-1 px-2 text-xs"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              Reply
            </Button>

            {comment.replyCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                aria-expanded={showReplies}
                className="h-8 gap-1 px-2 text-xs"
                onClick={() =>
                  setShowReplies((value) => !value)
                }
              >
                {showReplies ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}

                {comment.replyCount}{" "}
                {comment.replyCount === 1
                  ? "reply"
                  : "replies"}
              </Button>
            )}
          </div>
        )}

        {replying && (
          <CommentForm
            placeholder="Write a reply..."
            submitLabel="Reply"
            onCancel={() =>
              setReplying(false)
            }
            onSubmit={async (content) => {
              await create.mutateAsync({
                targetType: target.targetType,
                targetId: target.targetId,
                parentCommentId: comment.id,
                content,
              });

              setReplying(false);
              setShowReplies(true);
            }}
          />
        )}

        {showReplies && (
          <div
            className={cn(
              "min-w-0 space-y-1",

              depth < 2
                ? "ml-2 border-l-2 border-primary/20 pl-3"
                : "border-t border-border/50 pt-2",
            )}
          >
            <CommentList
              target={target}
              ownerId={ownerId}
              viewerId={viewerId}
              parentCommentId={comment.id}
              depth={depth + 1}
            />
          </div>
        )}
      </article>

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
              Delete comment?
            </AlertDialogTitle>

            <AlertDialogDescription>
              This comment and all its nested replies
              will be permanently deleted.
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
              className="bg-destructive text-destructive-foreground"
              onClick={(event) => {
                event.preventDefault();

                void runAction(async () => {
                  await remove.mutateAsync(
                    comment.id,
                  );

                  setDeleteOpen(false);

                  toast({
                    title: "Comment deleted",
                  });
                });
              }}
            >
              {remove.isPending
                ? "Deleting..."
                : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

function CommentList({
  target,
  ownerId,
  viewerId,
  parentCommentId = null,
  depth = 0,
}: ListProps) {
  const query = useInfiniteComments(
    target,
    parentCommentId,
  );

  const items = [
    ...new Map(
      (query.data?.pages ?? [])
        .flatMap((page) => page.items)
        .map((item) => [
          item.id,
          item,
        ]),
    ).values(),
  ];

  if (query.isPending) {
    return (
      <div className="flex justify-center p-6">
        <Loader2
          aria-label="Loading comments"
          className="h-5 w-5 animate-spin"
        />
      </div>
    );
  }

  if (query.isError && !query.data) {
    return (
      <div className="space-y-3 p-4 text-center">
        <p className="text-sm text-muted-foreground">
          Unable to load comments.
        </p>

        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            void query.refetch()
          }
        >
          Try again
        </Button>
      </div>
    );
  }

  if (!items.length) {
    return (
      <div className="flex flex-col items-center gap-3 px-4 py-10 text-center">
        <div
          className="flex h-11 w-11 items-center
            justify-center rounded-xl bg-primary/10"
        >
          <MessageCircle className="h-5 w-5 text-primary" />
        </div>

        <p className="text-sm font-medium">
          {parentCommentId
            ? "No replies yet"
            : "No comments yet"}
        </p>

        {!parentCommentId && (
          <p className="text-xs text-muted-foreground">
            Be the first to start the conversation.
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {items.map((comment) => (
        <CommentItem
          key={`${viewerId}:${comment.id}`}
          comment={comment}
          target={target}
          ownerId={ownerId}
          viewerId={viewerId}
          depth={depth}
        />
      ))}

      {query.hasNextPage && (
        <Button
          variant="ghost"
          size="sm"
          className="w-full text-xs"
          disabled={query.isFetching}
          onClick={() =>
            void query.fetchNextPage()
          }
        >
          {query.isFetchingNextPage
            ? "Loading..."
            : query.isFetchNextPageError
              ? "Try again"
              : parentCommentId
                ? "Load more replies"
                : "Load more comments"}
        </Button>
      )}
    </div>
  );
}

export default function CommentThread({
  target,
  ownerId,
}: ThreadProps) {
  const { user, isReady } = useAuth();

  const create = useCreateComment();

  if (!isReady || !user) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto p-2">
        <CommentList
          target={target}
          ownerId={ownerId}
          viewerId={user.id}
        />
      </div>

      <div
        className="shrink-0 border-t bg-card p-3
          pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      >
        <CommentForm
          onSubmit={async (content) => {
            await create.mutateAsync({
              targetType: target.targetType,
              targetId: target.targetId,
              parentCommentId: null,
              content,
            });
          }}
        />
      </div>
    </div>
  );
}
