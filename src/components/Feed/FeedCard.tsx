"use client";

import { useState } from "react";
import Link from "next/link";

import {
  ArrowBigUp,
  ArrowBigDown,
  Heart,
  MessageCircle,
  MessageSquare,
  Bookmark,
  Repeat2,
  Share2,
  Eye,
  CheckCircle2,
} from "lucide-react";

import type { FeedItem } from "@/types/api";

import { useVote } from "@/hooks/mutations/useVote";
import { useLikePost } from "@/hooks/mutations/usePostMutations";
import { useBookmark } from "@/hooks/mutations/useBookmark";
import { useRepost } from "@/hooks/mutations/useRepost";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

import {
  Avatar,
  AvatarImage,
  AvatarFallback,
} from "@/components/ui/avatar";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from "@/components/ui/dialog";

import { useToast } from "@/components/ui/use-toast";
import { useAuth } from "@/providers/auth-provider";
import { ApiError } from "@/lib/api-client";
import { animateReaction } from "@/lib/reaction-animation";
import { buildHashtagPreview } from "@/lib/hashtags";

import TagComponent from "@/components/Utils/TagComponent";
import ShareBtn from "@/components/Utils/ShareBtn";
import RichTextViewer from "@/components/Text-Editor/RichTextViewer";
import HashtagText from
  "@/components/Text-Editor/HashtagText";
import RelativeTime from
  "@/components/Utils/RelativeTime";

import { getInitials } from "@/helper/getInitials";
import { cn } from "@/lib/utils";
import ContentActions from "./ContentActions";

const contentLabels = {
  doubt: "Doubt",
  discussion: "Discussion",
  suggestion: "Suggestion",
} as const;

const categoryStyles = {
  doubt: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  discussion: "bg-blue-500/10 text-blue-700 dark:text-blue-400",
  suggestion: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
} as const;

export default function FeedCard({
  item,
  variant = "feed",
}: {
  item: FeedItem;
  variant?: "feed" | "detail";
}) {
  const isDetail = variant === "detail";

  const { toast } = useToast();
  const { user } = useAuth();

  const vote = useVote();
  const like = useLikePost();
  const bookmark = useBookmark();
  const repost = useRepost();

  const [shareOpen, setShareOpen] = useState(false);
  const [shareUrl, setShareUrl] = useState("");

  const data = item.data;
  const acceptedAnswerId =
    item.targetType === "question"
      ? item.data.acceptedAnswerId
      : null;

  const isOwnContent =
    Boolean(user && user.id === data.authorId);

  const target = {
    targetType: item.targetType,
    targetId: item.targetId,
  };

  const href =
    item.targetType === "question"
      ? `/questions/${item.targetId}`
      : `/posts/${item.targetId}`;

  const body =
    item.targetType === "question"
      ? item.data.description
      : item.data.content;

  const document =
    item.targetType === "question"
      ? item.data.descriptionDocument
      : item.data.contentDocument;

  const pending =
    vote.isPending ||
    like.isPending ||
    bookmark.isPending ||
    repost.isPending;

  async function runMutation(
    action: () => Promise<unknown>,
  ) {
    if (pending) return;

    try {
      await action();
    } catch (error) {
      const message =
        error instanceof ApiError &&
        error.status >= 400 &&
        error.status < 500
          ? error.message
          : "Please try again later.";

      toast({
        variant: "destructive",
        title: "Unable to complete action",
        description: message,
      });
    }
  }

  function handleVote(value: -1 | 1) {
    if (item.targetType !== "question") return;

    if (isOwnContent) {
      toast({
        title: "Voting unavailable",
        description:
          "You cannot vote on your own question.",
      });

      return;
    }

    const nextVote =
      item.data.viewerVote === value ? 0 : value;

    void runMutation(() =>
      vote.mutateAsync({
        id: item.targetId,
        vote: nextVote,
      }),
    );
  }

  function handleLike() {
    if (item.targetType !== "post") return;

    if (isOwnContent) {
      toast({
        title: "Liking unavailable",
        description:
          "You cannot like your own post.",
      });

      return;
    }

    const nextLiked = !item.data.liked;

    void runMutation(() =>
      like.mutateAsync({
        id: item.targetId,
        liked: nextLiked,
      }),
    );
  }

  function handleBookmark() {
    void runMutation(() =>
      bookmark.mutateAsync({
        ...target,
        bookmarked: !data.bookmarked,
      }),
    );
  }

  function handleRepost() {
    void runMutation(() =>
      repost.mutateAsync({
        ...target,
        reposted: !data.reposted,
      }),
    );
  }

  return (
    <Card
      className={cn(
        "overflow-hidden rounded-xl",
        "border bg-card",

        isDetail
          ? "shadow-sm"
          : "transition-colors duration-200 hover:border-primary/25",
      )}
    >
      <CardContent
        className={cn(
          isDetail
            ? "space-y-6 p-4 sm:p-8"
            : "space-y-3 p-4 sm:p-5",
        )}
      >
        {item.repost && (
          <div className="flex items-center gap-2
            text-xs text-muted-foreground">
            <Repeat2 className="h-4 w-4" />

            <Link
              href={`/users/${item.repost.user.id}`}
              className="font-medium hover:text-foreground"
            >
              {item.repost.user.displayName}
            </Link>

            <span>reposted</span>
          </div>
        )}

        <div className="flex items-start
          justify-between gap-3">
          <Link
            href={`/users/${item.author.id}`}
            className="flex min-w-0 items-center gap-3"
          >
            <Avatar className="h-11 w-11">
              {item.author.avatarUrl && (
                <AvatarImage
                  src={item.author.avatarUrl}
                  alt={item.author.displayName}
                />
              )}

              <AvatarFallback
                className="bg-primary/10
                  font-semibold text-primary"
              >
                {getInitials(
                  item.author.displayName,
                  item.author.username,
                )}
              </AvatarFallback>
            </Avatar>

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold
                hover:text-primary">
                {item.author.displayName}
              </p>

              <div
                className="
                  flex flex-wrap items-center
                  gap-x-1.5 gap-y-0.5
                  text-xs text-muted-foreground
                "
              >
                <span className="min-w-0 truncate">
                  @{item.author.username}
                </span>

                <span aria-hidden="true">·</span>

                <RelativeTime
                  date={data.createdAt}
                  className="shrink-0"
                />
              </div>
            </div>
          </Link>

          <div className="flex shrink-0 items-center gap-1">
            {acceptedAnswerId ? (
              <Link
                href={`${href}?answer=${acceptedAnswerId}#answer-${acceptedAnswerId}`}
                aria-label="Solved doubt, view accepted answer"
                className="inline-flex shrink-0 items-center gap-1.5
                  rounded-md bg-emerald-500/10 px-2.5 py-1
                  text-xs font-medium text-emerald-700
                  transition-colors hover:bg-emerald-500/20
                  dark:text-emerald-400"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Solved doubt
              </Link>
            ) : (
              <span
                className={cn(
                  "shrink-0 rounded-md px-2.5 py-1",
                  "text-xs font-medium",
                  categoryStyles[item.contentType],
                )}
              >
                {contentLabels[item.contentType]}
              </span>
            )}

            {isOwnContent && (
              <ContentActions
                item={item}
                isDetail={isDetail}
                disabled={pending}
              />
            )}
          </div>
        </div>

        <div className="space-y-3">
          {isDetail ? (
            <h1
              className="break-words text-2xl font-bold
                leading-tight tracking-tight sm:text-3xl"
            >
              {data.title}
            </h1>
          ) : (
            <Link
              href={href}
              className="block break-words text-lg
                font-semibold leading-snug tracking-tight
                hover:text-primary"
            >
              {data.title}
            </Link>
          )}

          {isDetail ? (
            <RichTextViewer
              document={document}
              text={body}
              linkHashtags
              className="devnexus-reading"
            />
          ) : (
            <p
              className="
                line-clamp-3 whitespace-pre-wrap
                break-words text-sm leading-relaxed
                text-muted-foreground
              "
            >
              <HashtagText
                parts={
                  data.hashtagPreview ??
                  buildHashtagPreview(document, body)
                }
              />
            </p>
          )}

          <TagComponent tags={data.tags} />
        </div>

        <div
          className="flex flex-wrap items-center
            gap-x-4 gap-y-2 text-xs text-muted-foreground"
        >
            <span className="flex items-center gap-1.5">
              <Eye className="h-4 w-4" />
              {data.views.toLocaleString()}{" "}
              {data.views === 1 ? "view" : "views"}
            </span>

            {item.targetType === "question" && (
              <>
                <Link
                  href={`${href}#answers`}
                  className="flex items-center gap-1.5
                    hover:text-primary"
                >
                  <MessageSquare className="h-4 w-4" />

                  {item.data.answerCount}{" "}
                  {item.data.answerCount === 1
                    ? "answer"
                    : "answers"}
                </Link>

              </>
            )}
        </div>

        <div className="flex flex-wrap items-center
          justify-between gap-2 border-t pt-3">
          <div className="flex flex-wrap items-center gap-1">
            {item.targetType === "question" ? (
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={pending}
                  aria-label="Upvote doubt"
                  aria-pressed={item.data.viewerVote === 1}
                  onClick={(event) => {
                    if (!pending && !isOwnContent) {
                      animateReaction(
                        event.currentTarget,
                        "upvote",
                      );
                    }

                    handleVote(1);
                  }}
                  className={cn(
                    "h-9 w-9 transition-colors disabled:opacity-100",
                    item.data.viewerVote === 1
                      ? "text-foreground hover:text-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <ArrowBigUp
                    className={cn(
                      "h-5 w-5",
                      item.data.viewerVote === 1 && "fill-current",
                    )}
                  />
                </Button>

                <span
                  aria-label={`${item.data.votes} votes`}
                  className="min-w-5 text-center
                    text-sm font-medium tabular-nums"
                >
                  {item.data.votes}
                </span>

                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={pending}
                  aria-label="Downvote doubt"
                  aria-pressed={item.data.viewerVote === -1}
                  onClick={(event) => {
                    if (!pending && !isOwnContent) {
                      animateReaction(
                        event.currentTarget,
                        "downvote",
                      );
                    }

                    handleVote(-1);
                  }}
                  className={cn(
                    "h-9 w-9 transition-colors disabled:opacity-100",
                    item.data.viewerVote === -1
                      ? "text-foreground hover:text-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <ArrowBigDown
                    className={cn(
                      "h-5 w-5",
                      item.data.viewerVote === -1 && "fill-current",
                    )}
                  />
                </Button>
              </div>
            ) : (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={pending}
                aria-label="Like post"
                aria-pressed={item.data.liked}
                onClick={(event) => {
                  if (!pending && !isOwnContent) {
                    animateReaction(
                      event.currentTarget,
                      "like",
                    );
                  }

                  handleLike();
                }}
                className={cn(
                  "gap-2 transition-colors disabled:opacity-100",
                  item.data.liked
                    ? "text-rose-500 hover:text-rose-500"
                    : "text-muted-foreground hover:text-rose-500",
                )}
              >
                <Heart
                  className={cn(
                    "h-5 w-5",
                    item.data.liked && "fill-current",
                  )}
                />

                <span className="tabular-nums">
                  {item.data.likeCount}
                </span>
              </Button>
            )}

            <Button
              variant="ghost"
              size="sm"
              className="gap-2"
              asChild
            >
              <Link
                href={`${href}?comments=${item.targetType}`}
                scroll={!isDetail}
                aria-label={`View ${data.commentCount} comments`}
              >
                <MessageCircle className="h-5 w-5" />
                {data.commentCount}
              </Link>
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={pending}
              aria-label={
                data.reposted ? "Remove repost" : "Repost"
              }
              aria-pressed={data.reposted}
              onClick={(event) => {
                if (!pending) {
                  animateReaction(
                    event.currentTarget,
                    "repost",
                  );
                }

                handleRepost();
              }}
              className={cn(
                "gap-2 transition-colors disabled:opacity-100",
                data.reposted
                  ? "text-emerald-600 hover:text-emerald-600 dark:text-emerald-400 dark:hover:text-emerald-400"
                  : "text-muted-foreground hover:text-emerald-500",
              )}
            >
              <Repeat2 className="h-5 w-5" />

              <span className="tabular-nums">
                {data.repostCount}
              </span>
            </Button>
          </div>

          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              disabled={pending}
              aria-label={
                data.bookmarked
                  ? "Remove bookmark"
                  : "Bookmark"
              }
              aria-pressed={data.bookmarked}
              onClick={(event) => {
                if (!pending) {
                  animateReaction(
                    event.currentTarget,
                    "bookmark",
                  );
                }

                handleBookmark();
              }}
              className={cn(
                "transition-colors disabled:opacity-100",
                data.bookmarked
                  ? "text-primary hover:text-primary"
                  : "text-muted-foreground hover:text-primary",
              )}
            >
              <Bookmark
                className={cn(
                  "h-5 w-5",
                  data.bookmarked && "fill-current",
                )}
              />
            </Button>

            <Dialog
              open={shareOpen}
              onOpenChange={(open) => {
                if (open) {
                  setShareUrl(
                    new URL(
                      href,
                      window.location.origin,
                    ).toString(),
                  );
                }

                setShareOpen(open);
              }}
            >
              <DialogTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Share content"
                >
                  <Share2 className="h-5 w-5" />
                </Button>
              </DialogTrigger>

              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>Share content</DialogTitle>

                  <DialogDescription>
                    Share this {item.contentType} with others.
                  </DialogDescription>
                </DialogHeader>

                {shareOpen && shareUrl && (
                  <ShareBtn
                    url={shareUrl}
                    title={data.title}
                    description={body.slice(0, 240)}
                  />
                )}
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
