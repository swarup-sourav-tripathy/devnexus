"use client";

import Link from "next/link";

import {
  BookmarkMinus,
  Loader2,
} from "lucide-react";

import {
  useBookmark,
} from "@/hooks/mutations/useBookmark";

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
    if (mutation.isPending) {
      return;
    }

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
    <Card className="transition-shadow hover:shadow-md">
      <CardContent className="space-y-4 p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <Link
            href={`/users/${bookmark.authorId}`}
            className="flex min-w-0 items-center gap-3"
          >
            <ProfileAvatar
              profile={bookmark.author}
              className="h-9 w-9"
            />

            <div className="min-w-0">
              <p className="truncate text-sm font-medium hover:text-primary">
                {bookmark.author.displayName}
              </p>

              <p className="truncate text-xs text-muted-foreground">
                @{bookmark.author.username}
              </p>
            </div>
          </Link>

          <div className="flex shrink-0 items-center gap-2">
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
              className="hover:text-destructive"
              onClick={() =>
                void removeBookmark()
              }
            >
              {mutation.isPending ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <BookmarkMinus className="h-5 w-5" />
              )}
            </Button>
          </div>
        </div>

        <div className="space-y-2">
          <Link
            href={href}
            className="
              block break-words text-lg
              font-semibold leading-snug
              hover:text-primary
            "
          >
            {bookmark.title}
          </Link>

          {bookmark.excerpt && (
            <p
              className="
                line-clamp-3 whitespace-pre-wrap
                break-words text-sm leading-relaxed
                text-muted-foreground
              "
            >
              {bookmark.excerpt}
              {bookmark.excerpt.length >= 240
                ? "…"
                : ""}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 border-t pt-3">
          <time
            dateTime={bookmark.createdAt}
            className="text-xs text-muted-foreground"
          >
            Saved{" "}
            {new Date(
              bookmark.createdAt,
            ).toLocaleDateString(undefined, {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </time>

          <Link
            href={href}
            className="text-sm font-medium text-primary hover:underline"
          >
            View content
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
