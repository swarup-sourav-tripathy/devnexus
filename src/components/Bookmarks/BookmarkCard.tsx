"use client";

import Link from "next/link";

import {
  Bookmark as BookmarkIcon,
  Loader2,
} from "lucide-react";

import { useBookmark } from
  "@/hooks/mutations/useBookmark";

import { Button } from "@/components/ui/button";

import {
  Card,
  CardContent,
} from "@/components/ui/card";

import { useToast } from "@/components/ui/use-toast";
import { ApiError } from "@/lib/api-client";
import { cn } from "@/lib/utils";

import ProfileAvatar from
  "@/components/Profile/ProfileAvatar";

import type { Bookmark } from "@/types/api";

const labels = {
  doubt: "Doubt",
  discussion: "Discussion",
  suggestion: "Suggestion",
} as const;

const categoryStyles = {
  doubt:
    "bg-amber-500/10 text-amber-700 dark:text-amber-400",

  discussion:
    "bg-blue-500/10 text-blue-700 dark:text-blue-400",

  suggestion:
    "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
} as const;

export default function BookmarkCard({
  bookmark,
}: {
  bookmark: Bookmark;
}) {
  const { toast } = useToast();

  const mutation = useBookmark();

  const href =
    bookmark.targetType === "question"
      ? `/questions/${bookmark.targetId}`
      : `/posts/${bookmark.targetId}`;

  async function removeBookmark() {
    if (mutation.isPending) return;

    try {
      await mutation.mutateAsync({
        targetType: bookmark.targetType,

        targetId: bookmark.targetId,

        bookmarked: false,
      });

      toast({
        title: "Bookmark removed",
      });
    } catch (error) {
      toast({
        variant: "destructive",

        title: "Unable to remove bookmark",

        description:
          error instanceof ApiError &&
          error.status >= 400 &&
          error.status < 500
            ? error.message
            : "Please try again later.",
      });
    }
  }

  return (
    <Card
      className="group overflow-hidden
        rounded-xl transition-colors
        hover:border-primary/30"
    >
      <CardContent className="space-y-3 p-4 sm:p-5">
        <div
          className="flex items-center
            justify-between gap-2"
        >
          <span
            className={cn(
              "rounded-md px-2.5 py-1",
              "text-xs font-medium",

              categoryStyles[
                bookmark.contentType
              ],
            )}
          >
            {labels[bookmark.contentType]}
          </span>

          <Button
            type="button"

            size="icon"

            variant="ghost"

            disabled={mutation.isPending}

            aria-label="Remove bookmark"

            title="Remove bookmark"

            className="h-9 w-9 text-primary
              transition-colors
              hover:text-destructive
              disabled:opacity-100
              motion-safe:active:scale-90"

            onClick={() => void removeBookmark()}
          >
            {mutation.isPending ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <BookmarkIcon className="h-5 w-5 fill-current" />
            )}
          </Button>
        </div>

        <div className="space-y-2">
          <Link
            href={href}
            className="block break-words
              text-base font-semibold
              leading-snug transition-colors
              hover:text-primary sm:text-lg"
          >
            {bookmark.title}
          </Link>

          {bookmark.excerpt && (
            <p
              className="line-clamp-2
                whitespace-pre-wrap break-words
                text-sm leading-relaxed
                text-muted-foreground"
            >
              {bookmark.excerpt}

              {bookmark.excerpt.length >= 240
                ? "..."
                : ""}
            </p>
          )}
        </div>

        <div
          className="flex flex-wrap items-center
            justify-between gap-x-4 gap-y-3
            border-t pt-3"
        >
          <Link
            href={`/users/${bookmark.authorId}`}

            className="flex min-w-0 items-center gap-2
              transition-colors hover:text-primary"
          >
            <ProfileAvatar
              profile={bookmark.author}
              className="h-7 w-7"
            />

            <span
              className="max-w-[180px]
                truncate text-xs font-medium"
            >
              {bookmark.author.displayName}
            </span>
          </Link>

          <time
            dateTime={bookmark.createdAt}

            className="text-xs text-muted-foreground"
          >
            Saved{" "}
            {new Date(
              bookmark.createdAt,
            ).toLocaleDateString("en-GB", {
              day: "numeric",
              month: "short",
              year: "numeric",
              timeZone: "UTC",
            })}
          </time>
        </div>
      </CardContent>
    </Card>
  );
}
