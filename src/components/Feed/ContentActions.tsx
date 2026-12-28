"use client";

import { useRef, useState } from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  MoreHorizontal,
  Pencil,
  Trash2,
  Loader2,
} from "lucide-react";

import {
  useDeleteQuestion,
} from "@/hooks/mutations/useQuestionMutations";

import {
  useDeletePost,
} from "@/hooks/mutations/usePostMutations";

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

import { useAuth } from "@/providers/auth-provider";
import { ApiError } from "@/lib/api-client";

import type { FeedItem } from "@/types/api";

interface ContentActionsProps {
  item: FeedItem;
  isDetail?: boolean;
  disabled?: boolean;
}

export default function ContentActions({
  item,
  isDetail = false,
  disabled = false,
}: ContentActionsProps) {
  const router = useRouter();

  const { toast } = useToast();

  const { user, isReady } = useAuth();

  const deleteQuestion = useDeleteQuestion();

  const deletePost = useDeletePost();

  const [deleteOpen, setDeleteOpen] =
    useState(false);

  const deleteLock = useRef(false);

  const pending =
    deleteQuestion.isPending ||
    deletePost.isPending;

  const isQuestion =
    item.targetType === "question";

  const href = isQuestion
    ? `/questions/${item.targetId}`
    : `/posts/${item.targetId}`;

  const label = isQuestion
    ? "doubt"
    : "post";

  async function handleDelete() {
    if (deleteLock.current || pending) {
      return;
    }

    deleteLock.current = true;

    try {
      if (isQuestion) {
        await deleteQuestion.mutateAsync(
          item.targetId,
        );
      } else {
        await deletePost.mutateAsync(
          item.targetId,
        );
      }

      setDeleteOpen(false);

      toast({
        title: "Content deleted",

        description:
          `Your ${label} has been deleted successfully.`,
      });

      if (
        isDetail &&
        window.location.pathname === href
      ) {
        router.replace("/home");
      }
    } catch (error) {
      toast({
        variant: "destructive",

        title: "Unable to delete content",

        description:
          error instanceof ApiError &&
          error.status >= 400 &&
          error.status < 500
            ? error.message
            : "Please try again later.",
      });
    } finally {
      deleteLock.current = false;
    }
  }

  if (
    !isReady ||
    user?.id !== item.data.authorId
  ) {
    return null;
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            disabled={disabled || pending}
            aria-label="Content actions"
            className="h-8 w-8"
          >
            <MoreHorizontal className="h-5 w-5" />
          </Button>
        </DropdownMenuTrigger>

        <DropdownMenuContent align="end">
          <DropdownMenuItem asChild>
            <Link href={`${href}/edit`}>
              <Pencil className="mr-2 h-4 w-4" />

              Edit
            </Link>
          </DropdownMenuItem>

          <DropdownMenuItem
            className="
              text-destructive
              focus:text-destructive
            "
            onSelect={() => setDeleteOpen(true)}
          >
            <Trash2 className="mr-2 h-4 w-4" />

            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog
        open={deleteOpen}
        onOpenChange={(open) => {
          if (!pending) {
            setDeleteOpen(open);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete this {label}?
            </AlertDialogTitle>

            <AlertDialogDescription>
              {isQuestion
                ? "This doubt and its answers, comments and associated interactions will be permanently deleted."
                : "This post and its comments and associated interactions will be permanently deleted."}

              {" "}This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>
              Cancel
            </AlertDialogCancel>

            <AlertDialogAction
              disabled={pending}
              className="
                gap-2 bg-destructive
                text-destructive-foreground
                hover:bg-destructive/90
              "
              onClick={(event) => {
                event.preventDefault();

                void handleDelete();
              }}
            >
              {pending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Delete"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
