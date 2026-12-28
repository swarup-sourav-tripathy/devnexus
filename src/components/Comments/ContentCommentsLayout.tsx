"use client";

import {
  useSyncExternalStore,
  type ReactNode,
} from "react";

import {
  usePathname,
  useRouter,
  useSearchParams,
} from "next/navigation";

import {
  Loader2,
  X,
} from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { Button } from "@/components/ui/button";

import {
  useAnswerById,
} from "@/hooks/queries/useAnswer";

import { idSchema } from "@/validation/common.validation";

import { cn } from "@/lib/utils";

import type {
  Question,
  Post,
  CommentTarget,
} from "@/types/api";

import CommentThread from "./CommentThread";

const desktopQuery =
  "(min-width: 1280px)";

function subscribe(
  callback: () => void,
) {
  const media = window.matchMedia(
    desktopQuery,
  );

  media.addEventListener(
    "change",
    callback,
  );

  return () => {
    media.removeEventListener(
      "change",
      callback,
    );
  };
}

function useDesktop() {
  return useSyncExternalStore(
    subscribe,

    () =>
      window.matchMedia(
        desktopQuery,
      ).matches,

    () => false,
  );
}

interface ThreadInfo {
  target: CommentTarget;
  ownerId: string;
  count: number;
}

export default function ContentCommentsLayout({
  content,
  children,
}: {
  content: Question | Post;
  children: ReactNode;
}) {
  const router = useRouter();

  const pathname = usePathname();

  const searchParams = useSearchParams();

  const desktop = useDesktop();

  const targetType =
    content.contentType === "doubt"
      ? "question"
      : "post";

  const mode = searchParams.get("comments");

  const primaryOpen =
    mode === targetType;

  const answerOpen =
    targetType === "question" &&
    mode === "answer";

  const open =
    primaryOpen || answerOpen;

  const parsedAnswerId =
    idSchema.safeParse(
      searchParams.get("answer"),
    );

  const answerId =
    parsedAnswerId.success
      ? parsedAnswerId.data
      : "";

  const answerQuery = useAnswerById(
    answerId,
    answerOpen && Boolean(answerId),
  );

  let thread: ThreadInfo | undefined;

  if (primaryOpen) {
    thread = {
      target: {
        targetType,
        targetId: content.id,
      },

      ownerId: content.authorId,

      count: content.commentCount,
    };
  }

  if (
    answerOpen &&
    answerQuery.data?.questionId === content.id
  ) {
    thread = {
      target: {
        targetType: "answer",
        targetId: answerQuery.data.id,
      },

      ownerId: answerQuery.data.authorId,

      count: answerQuery.data.commentCount,
    };
  }

  function closePanel() {
    const params = new URLSearchParams(
      searchParams.toString(),
    );

    params.delete("comments");

    router.replace(
      `${pathname}${
        params.size
          ? `?${params.toString()}`
          : ""
      }${window.location.hash}`,
      {
        scroll: false,
      },
    );
  }

  const title = thread
    ? `Comments (${thread.count})`
    : "Comments";

  const panelBody = thread ? (
    <CommentThread
      key={`${thread.target.targetType}:${thread.target.targetId}`}
      target={thread.target}
      ownerId={thread.ownerId}
    />
  ) : answerOpen &&
    answerId &&
    answerQuery.isPending ? (
    <div className="flex flex-1 items-center justify-center">
      <Loader2 className="h-5 w-5 animate-spin" />
    </div>
  ) : (
    <div className="space-y-3 p-6 text-center">
      <p className="text-sm text-muted-foreground">
        Unable to open this comment thread.
      </p>

      {answerQuery.isError && answerId && (
        <Button
          variant="outline"
          onClick={() =>
            void answerQuery.refetch()
          }
        >
          Try again
        </Button>
      )}
    </div>
  );

  return (
    <div
      className={cn(
        "mx-auto w-full",

        open && desktop
          ? "grid max-w-[84rem] grid-cols-[minmax(0,1fr)_360px] gap-5"
          : "max-w-4xl",
      )}
    >
      <div className="min-w-0 space-y-5">
        {children}
      </div>

      {open && desktop && (
        <aside
          aria-label="Comment panel"
          className="sticky top-20 flex h-[calc(100dvh-6rem)] min-h-0 flex-col self-start overflow-hidden rounded-xl border bg-card"
        >
          <header className="flex shrink-0 items-center justify-between border-b px-4 py-3">
            <h2 className="font-semibold">
              {title}
            </h2>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Close comments"
              onClick={closePanel}
            >
              <X className="h-4 w-4" />
            </Button>
          </header>

          {panelBody}
        </aside>
      )}

      {open && !desktop && (
        <Dialog
          open={open}
          onOpenChange={(value) => {
            if (!value) {
              closePanel();
            }
          }}
        >
          <DialogContent
            className="
              bottom-0 left-0 top-auto
              flex h-[85dvh] w-full
              max-w-none translate-x-0
              translate-y-0 flex-col
              gap-0 overflow-hidden
              rounded-t-xl p-0

              sm:bottom-0 sm:left-auto
              sm:right-0 sm:top-0
              sm:h-dvh sm:w-[420px]
              sm:max-w-[420px]
              sm:rounded-none
            "
          >
            <DialogHeader className="shrink-0 border-b p-4 pr-12 text-left">
              <DialogTitle>
                {title}
              </DialogTitle>

              <DialogDescription className="sr-only">
                Read comments and participate
                in the conversation.
              </DialogDescription>
            </DialogHeader>

            {panelBody}
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
