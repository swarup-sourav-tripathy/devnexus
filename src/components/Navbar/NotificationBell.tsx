"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import {
  ArrowUp,
  Bell,
  Check,
  CheckCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Heart,
  Loader2,
  MessageSquare,
  MessagesSquare,
  RefreshCw,
  Repeat2,
  UserPlus,
} from "lucide-react";

import {
  useNotifications,
  useUnreadNotificationCount,
} from "@/hooks/queries/useNotifications";
import {
  useMarkNotificationRead,
  useMarkAllNotificationsRead,
} from "@/hooks/mutations/useNotificationMutations";

import { Button } from "@/components/ui/button";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/components/ui/use-toast";
import { cn } from "@/lib/utils";
import type { Notification } from "@/types/api";

type Filter = "all" | "unread";

const relativeTime = new Intl.RelativeTimeFormat("en", {
  numeric: "auto",
  style: "short",
});

function formatRelativeTime(value: string, now: number) {
  const timestamp = new Date(value).getTime();
  if (!Number.isFinite(timestamp)) return "Unknown time";

  const seconds = Math.max(0, Math.floor((now - timestamp) / 1000));

  if (seconds < 60) return "Just now";
  if (seconds < 3600) return relativeTime.format(-Math.floor(seconds / 60), "minute");
  if (seconds < 86400) return relativeTime.format(-Math.floor(seconds / 3600), "hour");
  if (seconds < 604800) return relativeTime.format(-Math.floor(seconds / 86400), "day");
  if (seconds < 2592000) return relativeTime.format(-Math.floor(seconds / 604800), "week");
  if (seconds < 31536000) return relativeTime.format(-Math.floor(seconds / 2592000), "month");

  return relativeTime.format(-Math.floor(seconds / 31536000), "year");
}

// Preserve internal query strings and hash anchors, but reject external URLs.
function getInternalLink(link: string | null) {
  if (
    !link ||
    !link.startsWith("/") ||
    link.startsWith("//") ||
    /^\/%(?:2f|5c)/i.test(link) ||
    link.includes("\\") ||
    /[\u0000-\u001f\u007f]/.test(link)
  ) {
    return null;
  }

  try {
    const origin = "https://devnexus.invalid";
    const url = new URL(link, origin);

    if (
      url.origin !== origin ||
      url.pathname.startsWith("//")
    ) {
      return null;
    }

    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return null;
  }
}

function getNotificationHref(notification: Notification) {
  const link = getInternalLink(notification.link);

  if (link) return link;

  // A follow notification can safely link to its known actor's profile.
  if (
    notification.kind === "follow" &&
    notification.actor?.id
  ) {
    return `/users/${encodeURIComponent(notification.actor.id)}`;
  }

  return null;
}

function getNotificationStyle(kind: string) {
  switch (kind) {
    case "question_upvote":
    case "answer_upvote":
      return {
        Icon: ArrowUp,
        label: "Upvote",
        color: "bg-primary/10 text-primary",
      };
    case "post_like":
      return {
        Icon: Heart,
        label: "Like",
        color: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
      };
    case "answer_accepted":
      return {
        Icon: CheckCircle2,
        label: "Accepted answer",
        color: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
      };
    case "question_answered":
      return {
        Icon: MessageSquare,
        label: "Answer",
        color: "bg-blue-500/10 text-blue-700 dark:text-blue-400",
      };
    case "content_comment":
    case "comment_reply":
      return {
        Icon: MessagesSquare,
        label: kind === "comment_reply" ? "Reply" : "Comment",
        color: "bg-blue-500/10 text-blue-700 dark:text-blue-400",
      };
    case "follow":
      return {
        Icon: UserPlus,
        label: "Follow",
        color: "bg-violet-500/10 text-violet-700 dark:text-violet-400",
      };
    case "repost":
    case "content_repost":
    case "post_repost":
    case "question_repost":
      return {
        Icon: Repeat2,
        label: "Repost",
        color: "bg-teal-500/10 text-teal-700 dark:text-teal-400",
      };
    default:
      return {
        Icon: Bell,
        label: "Notification",
        color: "bg-muted text-muted-foreground",
      };
  }
}

function getActorName(notification: Notification) {
  return (
    notification.actor?.displayName?.trim() ||
    notification.actor?.username?.trim() ||
    ""
  );
}

function getInitials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => Array.from(word)[0] ?? "")
      .join("")
      .toUpperCase() || "?"
  );
}

// Use the actor's username for the backend's generic actor messages.
function getNotificationActorMessage(notification: Notification) {
  const username = notification.actor?.username?.trim().replace(/^@+/, "");

  if (!username || !notification.actor?.id) {
    return {
      username: null,
      profileHref: null,
      suffix: notification.message,
    };
  }

  let suffix: string | undefined;

  if (/^Someone\b/i.test(notification.message)) {
    suffix = notification.message.replace(/^Someone\b/i, "");
  } else if (
    notification.kind === "follow" &&
    /^You have a new follower[.!]?$/i.test(notification.message)
  ) {
    suffix = " followed you.";
  } else if (
    notification.kind === "answer_accepted" &&
    /^Your answer was accepted by the question author[.!]?$/i.test(notification.message)
  ) {
    suffix = " accepted your answer.";
  }

  if (
    suffix === undefined &&
    /^reposted\b/i.test(notification.message)
  ) {
    suffix = " " + notification.message.replace(
      /^reposted\b/i,
      "reposted",
    );
  }

  // Leave custom or system messages intact instead of guessing their meaning.
  if (suffix === undefined) {
    return {
      username: null,
      profileHref: null,
      suffix: notification.message,
    };
  }

  return {
    username: `@${username}`,
    profileHref: `/users/${encodeURIComponent(notification.actor.id)}`,
    suffix,
  };
}

function NotificationSkeleton() {
  return (
    <div role="status" aria-label="Loading notifications">
      {Array.from({ length: 4 }, (_, index) => (
        <div
          key={index}
          className="flex gap-3 border-b px-4 py-4 last:border-b-0"
          aria-hidden="true"
        >
          <div className="h-10 w-10 shrink-0 rounded-full bg-muted motion-safe:animate-pulse" />
          <div className="min-w-0 flex-1 space-y-2">
            <div className="h-3 w-3/4 rounded bg-muted motion-safe:animate-pulse" />
            <div className="h-3 w-1/2 rounded bg-muted motion-safe:animate-pulse" />
            <div className="h-2 w-16 rounded bg-muted motion-safe:animate-pulse" />
          </div>
        </div>
      ))}
      <span className="sr-only">Loading notifications...</span>
    </div>
  );
}

function NotificationRow({
  notification,
  now,
  busy,
  pendingId,
  onSelect,
}: {
  notification: Notification;
  now: number;
  busy: boolean;
  pendingId?: string;
  onSelect: (notification: Notification) => void;
}) {
  const { Icon, color, label } = getNotificationStyle(notification.kind);
  const actorName = getActorName(notification);
  const actorMessage = getNotificationActorMessage(notification);
  const message = `${actorMessage.username ?? ""}${actorMessage.suffix}`;
  const link = getNotificationHref(notification);
  const actionable = Boolean(link) || !notification.read;
  const marking = pendingId === notification.id;
  const timestamp = new Date(notification.createdAt);
  const validDate = Number.isFinite(timestamp.getTime());

  return (
    <div
      role="group"
      className={cn(
        "relative isolate border-b px-4 py-3.5 last:border-b-0",
        !notification.read && "bg-primary/5",
      )}
    >
      {/* The full-row action and profile link are sibling menu items.
          This avoids nested interactive elements and competing navigation. */}
      <DropdownMenuItem
        disabled={busy || !actionable}
        onSelect={(event) => {
          event.preventDefault();
          onSelect(notification);
        }}
        textValue={message}
        aria-label={`${notification.read ? "Read" : "Unread"} ${label.toLowerCase()}: ${message} ${formatRelativeTime(notification.createdAt, now)}`}
        className={cn(
          "absolute inset-0 z-0 rounded-none p-0 focus:bg-accent data-[disabled]:opacity-100",
          actionable ? "cursor-pointer" : "cursor-default",
        )}
      />

      <div className="pointer-events-none relative z-10 flex w-full items-start gap-3">
        <div className="relative shrink-0">
          {notification.actor ? (
            <>
              <Avatar className="h-10 w-10 border border-border/60">
                {notification.actor.avatarUrl && (
                  <AvatarImage
                    src={notification.actor.avatarUrl}
                    alt={actorName}
                  />
                )}
                <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                  {getInitials(actorName)}
                </AvatarFallback>
              </Avatar>

              <span
                title={label}
                className={cn(
                  "absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full ring-2 ring-popover",
                  color,
                )}
                aria-hidden="true"
              >
                <Icon className="h-3 w-3" />
              </span>
            </>
          ) : (
            <div
              className={cn("flex h-10 w-10 items-center justify-center rounded-full", color)}
              aria-hidden="true"
            >
              <Icon className="h-5 w-5" />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p
            className={cn(
              "whitespace-normal break-words text-sm leading-relaxed",
              notification.read ? "text-foreground/85" : "font-medium text-foreground",
            )}
          >
            {actorMessage.username && actorMessage.profileHref && (
              <DropdownMenuItem
                asChild
                disabled={busy}
                textValue={actorMessage.username}
                className="pointer-events-auto inline cursor-pointer rounded-sm p-0 text-sm font-semibold text-primary underline-offset-4 hover:underline focus:bg-primary/10 focus:text-primary focus:underline"
              >
                <Link
                  href={actorMessage.profileHref}
                  prefetch={false}
                  aria-label={`View ${actorMessage.username}'s profile`}
                >
                  {actorMessage.username}
                </Link>
              </DropdownMenuItem>
            )}
            {actorMessage.suffix}
          </p>

          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
            <time
              dateTime={validDate ? notification.createdAt : undefined}
              title={validDate ? timestamp.toLocaleString() : undefined}
              className="text-xs text-muted-foreground"
            >
              {formatRelativeTime(notification.createdAt, now)}
            </time>
            {!link && !notification.read && (
              <span className="text-xs text-muted-foreground">
                · Mark as read
              </span>
            )}
          </div>
        </div>

        <div className="mt-1.5 flex w-3 shrink-0 justify-center">
          {marking ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" aria-hidden="true" />
          ) : !notification.read ? (
            <span className="mt-1 h-2 w-2 rounded-full bg-primary" aria-hidden="true" />
          ) : null}
        </div>
      </div>
    </div>
  );
}

export default function NotificationBell() {
  const router = useRouter();
  const { toast } = useToast();

  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");
  const [cursors, setCursors] = useState<string[]>([]);
  const [now, setNow] = useState(() => Date.now());
  const listRef = useRef<HTMLDivElement>(null);
  const actionLock = useRef(false);

  const cursor = cursors[cursors.length - 1];
  const countQuery = useUnreadNotificationCount();

  const notifications = useNotifications(
    {
      status: filter,
      limit: 10,
      ...(cursor ? { cursor } : {}),
    },
    open,
  );

  const markRead = useMarkNotificationRead();
  const markAll = useMarkAllNotificationsRead();

  const unreadCount = countQuery.data?.unreadCount;
  const items = notifications.data?.items;
  const canMarkAll =
    unreadCount !== 0 ||
    Boolean(items?.some((item) => !item.read));

  const actionPending = markRead.isPending || markAll.isPending;

  // Relative times update once per minute, only while the panel is open.
  useEffect(() => {
    if (!open) return;

    const interval = window.setInterval(() => {
      setNow(Date.now());
    }, 60_000);

    return () => window.clearInterval(interval);
  }, [open]);

  function scrollToTop() {
    listRef.current?.scrollTo({ top: 0 });
  }

  function changeFilter(value: Filter) {
    if (actionLock.current || filter === value) return;
    setFilter(value);
    setCursors([]);
    scrollToTop();
  }

  async function handleNotification(notification: Notification) {
    if (actionLock.current || actionPending) return;

    actionLock.current = true;
    const link = getNotificationHref(notification);

    try {
      if (!notification.read) {
        await markRead.mutateAsync(notification.id);

        if (filter === "unread") {
          setCursors([]);
          scrollToTop();
        }
      }
    } catch {
      toast({
        variant: "destructive",
        title: "Unable to mark notification as read",
        description: "Please try again.",
      });
    } finally {
      actionLock.current = false;
    }

    if (link) {
      setOpen(false);
      router.push(link);
    }
  }

  async function handleMarkAll() {
    if (actionLock.current || actionPending || !canMarkAll) return;

    actionLock.current = true;

    try {
      await markAll.mutateAsync();
      setCursors([]);
      scrollToTop();
    } catch {
      toast({
        variant: "destructive",
        title: "Unable to update notifications",
        description: "Please try again.",
      });
    } finally {
      actionLock.current = false;
    }
  }

  function goBack() {
    setCursors((previous) => previous.slice(0, -1));
    scrollToTop();
  }

  function goForward() {
    const next = notifications.data?.nextCursor;

    if (next) {
      setCursors((previous) => [...previous, next]);
      scrollToTop();
    }
  }

  return (
    <DropdownMenu
      open={open}
      onOpenChange={(value) => {
        setOpen(value);

        if (value) {
          setNow(Date.now());
          setCursors([]);
          setFilter("all");
        }
      }}
    >
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={
            unreadCount !== undefined
              ? `Notifications, ${unreadCount} unread`
              : "Notifications"
          }
          className={cn(
            "relative h-10 w-10 rounded-full transition-colors",
            open && "bg-accent text-accent-foreground",
          )}
        >
          <Bell className="h-5 w-5" aria-hidden="true" />
          {!!unreadCount && (
            <span
              aria-hidden="true"
              className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold tabular-nums text-destructive-foreground ring-2 ring-background"
            >
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        sideOffset={10}
        collisionPadding={12}
        className="flex max-h-[min(34rem,var(--radix-dropdown-menu-content-available-height))] w-[min(26rem,calc(100vw_-_1.5rem))] flex-col overflow-hidden rounded-xl p-0 shadow-xl"
      >
        <div className="shrink-0 px-4 pb-3 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <DropdownMenuLabel className="p-0">
              <p className="text-base font-semibold tracking-tight">Notifications</p>
              <p className="mt-0.5 text-xs font-normal text-muted-foreground" aria-live="polite">
                {unreadCount === undefined
                  ? "Recent activity"
                  : unreadCount === 0
                    ? "You are all caught up"
                    : `${unreadCount > 999 ? "999+" : unreadCount} unread`}
              </p>
            </DropdownMenuLabel>
            <DropdownMenuItem
              disabled={actionPending || !canMarkAll}
              onSelect={(event) => {
                event.preventDefault();
                void handleMarkAll();
              }}
              className="cursor-pointer gap-1.5 rounded-md px-2 py-2 text-xs font-medium text-primary focus:text-primary"
            >
              {markAll.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              Mark all as read
            </DropdownMenuItem>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-1 rounded-lg bg-muted p-1">
            {(["all", "unread"] as const).map((value) => (
              <DropdownMenuItem
                key={value}
                disabled={actionPending}
                aria-current={filter === value ? "true" : undefined}
                onSelect={(event) => {
                  event.preventDefault();
                  changeFilter(value);
                }}
                className={cn(
                  "cursor-pointer justify-center gap-2 rounded-md px-3 py-2 text-xs font-medium",
                  filter === value
                    ? "bg-background text-foreground shadow-sm focus:bg-background"
                    : "text-muted-foreground",
                )}
              >
                {value === "all" ? "All" : "Unread"}
                {value === "unread" && !!unreadCount && (
                  <span className="rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] tabular-nums text-primary">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </DropdownMenuItem>
            ))}
          </div>
        </div>

        <DropdownMenuSeparator className="m-0" />

        <div
          ref={listRef}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
          aria-label={filter === "unread" ? "Unread notifications" : "All notifications"}
          aria-busy={notifications.isPending || notifications.isFetching}
        >
          {notifications.isError && items && (
            <DropdownMenuItem
              onSelect={(event) => {
                event.preventDefault();
                void notifications.refetch();
              }}
              disabled={notifications.isFetching}
              className="cursor-pointer gap-2 rounded-none border-b px-4 py-2 text-xs text-muted-foreground"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Could not refresh. Try again
            </DropdownMenuItem>
          )}

          {notifications.isPending ? (
            <NotificationSkeleton />
          ) : notifications.isError && !items ? (
            <div className="flex flex-col items-center gap-3 px-6 py-10 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <Bell className="h-6 w-6" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <p className="font-medium">Unable to load notifications</p>
                <p className="text-xs text-muted-foreground">Please try again.</p>
              </div>
              <DropdownMenuItem
                disabled={notifications.isFetching}
                onSelect={(event) => {
                  event.preventDefault();
                  void notifications.refetch();
                }}
                className="cursor-pointer gap-2 rounded-md border px-3 py-2 text-xs font-medium"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Try again
              </DropdownMenuItem>
            </div>
          ) : !items?.length ? (
            <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                {filter === "unread" ? (
                  <Check className="h-7 w-7 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                ) : (
                  <Bell className="h-7 w-7" aria-hidden="true" />
                )}
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold">
                  {filter === "unread" ? "No unread notifications" : "No notifications yet"}
                </p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {filter === "unread"
                    ? "You are all caught up."
                    : "Updates from your community activity will appear here."}
                </p>
              </div>
            </div>
          ) : (
            items.map((notification) => (
              <NotificationRow
                key={notification.id}
                notification={notification}
                now={now}
                busy={actionPending}
                pendingId={markRead.isPending ? markRead.variables : undefined}
                onSelect={(item) => void handleNotification(item)}
              />
            ))
          )}
        </div>

        {(cursors.length > 0 || notifications.data?.nextCursor) && (
          <>
            <DropdownMenuSeparator className="m-0" />
            <div className="flex shrink-0 items-center justify-between gap-2 px-3 py-2">
              <DropdownMenuItem
                disabled={!cursors.length || notifications.isFetching || actionPending}
                onSelect={(event) => {
                  event.preventDefault();
                  goBack();
                }}
                className="cursor-pointer gap-1 text-xs"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                Previous
              </DropdownMenuItem>

              <span className="flex min-w-0 items-center gap-1.5 text-xs tabular-nums text-muted-foreground">
                {notifications.isFetching && !notifications.isPending ? (
                  <Loader2 className="h-3 w-3 animate-spin" aria-label="Refreshing notifications" />
                ) : (
                  <>Page {cursors.length + 1}</>
                )}
              </span>

              <DropdownMenuItem
                disabled={!notifications.data?.nextCursor || notifications.isFetching || actionPending}
                onSelect={(event) => {
                  event.preventDefault();
                  goForward();
                }}
                className="cursor-pointer gap-1 text-xs"
              >
                Next
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </DropdownMenuItem>
            </div>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
