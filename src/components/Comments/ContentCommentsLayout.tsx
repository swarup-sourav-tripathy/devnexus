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
  AnimatePresence,
  motion,
  useReducedMotion,
} from "framer-motion";

import {
  Loader2,
  MessageCircle,
  X,
} from "lucide-react";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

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

type Viewport =
  | "desktop"
  | "tablet"
  | "mobile"
  | null;

const desktopQuery = "(min-width: 1280px)";
const tabletQuery = "(min-width: 640px)";

function subscribe(callback: () => void) {
  const desktop = window.matchMedia(desktopQuery);
  const tablet = window.matchMedia(tabletQuery);

  desktop.addEventListener("change", callback);
  tablet.addEventListener("change", callback);

  return () => {
    desktop.removeEventListener("change", callback);
    tablet.removeEventListener("change", callback);
  };
}

function getViewport(): Viewport {
  if (window.matchMedia(desktopQuery).matches) {
    return "desktop";
  }

  if (window.matchMedia(tabletQuery).matches) {
    return "tablet";
  }

  return "mobile";
}

function useViewport() {
  return useSyncExternalStore<Viewport>(
    subscribe,
    getViewport,
    () => null,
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

  const viewport = useViewport();
  const reducedMotion = useReducedMotion();

  const desktop = viewport === "desktop";

  const targetType =
    content.contentType === "doubt"
      ? "question"
      : "post";

  const mode = searchParams.get("comments");

  const primaryOpen = mode === targetType;

  const answerOpen =
    targetType === "question" &&
    mode === "answer";

  const open = primaryOpen || answerOpen;

  const parsedAnswerId = idSchema.safeParse(
    searchParams.get("answer"),
  );

  const answerId = parsedAnswerId.success
    ? parsedAnswerId.data.toLowerCase()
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

  const description = answerOpen
    ? "Answer discussion"
    : targetType === "question"
      ? "Question discussion"
      : "Post discussion";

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
      <Loader2
        aria-label="Loading comments"
        className="h-5 w-5 animate-spin"
      />
    </div>
  ) : (
    <div className="space-y-3 p-6 text-center">
      <p className="text-sm text-muted-foreground">
        Unable to open this comment thread.
      </p>

      {answerQuery.isError && answerId && (
        <Button
          variant="outline"
          onClick={() => void answerQuery.refetch()}
        >
          Try again
        </Button>
      )}
    </div>
  );

  return (
    <div
      className={cn(
        "mx-auto w-full max-w-[84rem]",

        desktop &&
          "grid items-start",

        desktop &&
          "motion-safe:transition-[grid-template-columns,gap] motion-safe:duration-300 motion-safe:ease-out",

        desktop &&
          (open
            ? "grid-cols-[minmax(0,1fr)_360px] gap-5"
            : "grid-cols-[minmax(0,1fr)_0px] gap-0"),
      )}
    >
      <div className="mx-auto w-full min-w-0 max-w-4xl space-y-5">
        {children}
      </div>

      <AnimatePresence initial={false}>
        {open && desktop && (
          <motion.aside
            key="desktop-comments"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{
              duration: reducedMotion ? 0 : 0.22,
            }}
            aria-label="Comment panel"
            className="sticky top-20 min-w-0 self-start overflow-hidden rounded-xl"
          >
            <div
              className="flex h-[calc(100dvh-6rem)]
                w-[360px] min-h-0 flex-col
                overflow-hidden rounded-xl border
                bg-card shadow-sm"
            >
              <header
                className="flex shrink-0 items-center
                  justify-between gap-2 border-b
                  px-4 py-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <MessageCircle className="h-4 w-4 text-primary" />

                    <h2 className="font-semibold">
                      {title}
                    </h2>
                  </div>

                  <p className="mt-1 text-xs text-muted-foreground">
                    {description}
                  </p>
                </div>

                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Close comments"
                  onClick={closePanel}
                  className="h-8 w-8 shrink-0"
                >
                  <X className="h-4 w-4" />
                </Button>
              </header>

              {panelBody}
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {viewport !== null && !desktop && (
        <Sheet
          open={open}
          onOpenChange={(value) => {
            if (!value) {
              closePanel();
            }
          }}
        >
          <SheetContent
            side={
              viewport === "mobile"
                ? "bottom"
                : "right"
            }
            className={cn(
              "flex min-h-0 flex-col gap-0 overflow-hidden p-0",
              "motion-reduce:!animate-none motion-reduce:!duration-0",

              viewport === "mobile"
                ? "h-[85dvh] max-h-[90dvh] rounded-t-2xl"
                : "h-dvh w-[420px] max-w-full sm:max-w-[420px]",
            )}
          >
            <SheetHeader className="shrink-0 border-b p-4 pr-12 text-left">
              <SheetTitle>{title}</SheetTitle>

              <SheetDescription>
                {description}
              </SheetDescription>
            </SheetHeader>

            {open && panelBody}
          </SheetContent>
        </Sheet>
      )}
    </div>
  );
}
