"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import {
  Bell,
  CheckCheck,
  Loader2,
  ChevronLeft,
  ChevronRight,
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

function getInternalLink(link: string | null) {
  if (
    !link ||
    !link.startsWith("/") ||
    link.startsWith("//") ||
    link.includes("\\") ||
    /[\u0000-\u001f\u007f]/.test(link)
  ) {
    return null;
  }

  try {
    const url = new URL(link, window.location.origin);

    if (
      url.origin !== window.location.origin ||
      url.pathname.startsWith("//")
    ) {
      return null;
    }

    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return null;
  }
}

export default function NotificationBell() {
  const router = useRouter();
  const { toast } = useToast();

  const [open, setOpen] = useState(false);

  const [cursors, setCursors] =
    useState<string[]>([]);

  const cursor = cursors[cursors.length - 1];

  const countQuery = useUnreadNotificationCount();

  const notifications = useNotifications(
    {
      status: "all",
      limit: 10,
      ...(cursor ? { cursor } : {}),
    },
    open,
  );

  const markRead = useMarkNotificationRead();
  const markAll = useMarkAllNotificationsRead();

  const unreadCount = countQuery.data?.unreadCount;

  const actionPending =
    markRead.isPending || markAll.isPending;

  async function handleNotification(
    notification: Notification,
  ) {
    if (actionPending) return;

    try {
      if (!notification.read) {
        await markRead.mutateAsync(notification.id);
      }
    } catch {
      toast({
        variant: "destructive",
        title: "Unable to mark notification as read",
        description: "Please try again.",
      });
    }

    const link = getInternalLink(notification.link);

    if (link) {
      setOpen(false);
      router.push(link);
    }
  }

  async function handleMarkAll() {
    if (actionPending) return;

    try {
      await markAll.mutateAsync();
    } catch {
      toast({
        variant: "destructive",
        title: "Unable to update notifications",
        description: "Please try again.",
      });
    }
  }

  return (
    <DropdownMenu
      open={open}
      onOpenChange={(value) => {
        setOpen(value);

        if (value) {
          setCursors([]);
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
          className="relative h-10 w-10 rounded-full"
        >
          <Bell className="h-5 w-5" />

          {!!unreadCount && (
            <span
              className="absolute -right-1 -top-1 flex
                h-5 min-w-5 items-center justify-center
                rounded-full bg-destructive px-1
                text-[10px] font-semibold text-white"
            >
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="w-[min(24rem,calc(100vw_-_2rem))] p-0"
      >
        <DropdownMenuLabel className="px-4 py-3">
          <p className="text-base font-semibold">
            Notifications
          </p>

          {unreadCount !== undefined && (
            <p className="mt-1 text-xs font-normal
              text-muted-foreground">
              {unreadCount} unread
            </p>
          )}
        </DropdownMenuLabel>

        <DropdownMenuItem
          disabled={actionPending || unreadCount === 0}
          onSelect={(event) => {
            event.preventDefault();
            void handleMarkAll();
          }}
          className="mx-2 cursor-pointer text-primary"
        >
          {markAll.isPending ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <CheckCheck className="mr-2 h-4 w-4" />
          )}

          Mark all as read
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <div className="max-h-[420px] overflow-y-auto">
          {notifications.isPending ? (
            <div className="flex justify-center p-8">
              <Loader2 className="h-5 w-5 animate-spin" />
            </div>
          ) : notifications.isError ? (
            <div className="space-y-3 p-6 text-center">
              <p className="text-sm text-muted-foreground">
                Unable to load notifications.
              </p>

              <DropdownMenuItem
                onSelect={(event) => {
                  event.preventDefault();
                  void notifications.refetch();
                }}
                className="justify-center"
              >
                Try again
              </DropdownMenuItem>
            </div>
          ) : !notifications.data?.items.length ? (
            <div className="flex flex-col items-center
              gap-3 px-6 py-10">
              <Bell className="h-8 w-8 text-muted-foreground" />

              <p className="text-sm text-muted-foreground">
                No notifications
              </p>
            </div>
          ) : (
            notifications.data.items.map((notification) => (
              <DropdownMenuItem
                key={notification.id}
                disabled={actionPending}
                onSelect={(event) => {
                  event.preventDefault();
                  void handleNotification(notification);
                }}
                className={cn(
                  "flex cursor-pointer items-start gap-3",
                  "rounded-none border-b px-4 py-3",
                  !notification.read && "bg-primary/5",
                )}
              >
                <Avatar className="h-9 w-9 shrink-0">
                  {notification.actor?.avatarUrl && (
                    <AvatarImage
                      src={notification.actor.avatarUrl}
                      alt={notification.actor.displayName}
                    />
                  )}

                  <AvatarFallback>
                    {notification.actor
                      ? notification.actor.displayName
                          .trim()
                          .slice(0, 1)
                          .toUpperCase()
                      : <Bell className="h-4 w-4" />}
                  </AvatarFallback>
                </Avatar>

                <div className="min-w-0 flex-1">
                  <p className="whitespace-normal
                    break-words text-sm leading-relaxed">
                    {notification.message}
                  </p>

                  <time
                    dateTime={notification.createdAt}
                    className="mt-1 block text-xs
                      text-muted-foreground"
                  >
                    {new Date(
                      notification.createdAt,
                    ).toLocaleString()}
                  </time>
                </div>

                {!notification.read && (
                  <span className="mt-2 h-2 w-2 shrink-0
                    rounded-full bg-primary" />
                )}
              </DropdownMenuItem>
            ))
          )}
        </div>

        {(cursors.length > 0 ||
          notifications.data?.nextCursor) && (
          <>
            <DropdownMenuSeparator />

            <div className="flex justify-between px-2 py-1">
              <DropdownMenuItem
                disabled={
                  !cursors.length ||
                  notifications.isFetching
                }
                onSelect={(event) => {
                  event.preventDefault();

                  setCursors((previous) =>
                    previous.slice(0, -1),
                  );
                }}
              >
                <ChevronLeft className="mr-1 h-4 w-4" />
                Previous
              </DropdownMenuItem>

              <DropdownMenuItem
                disabled={
                  !notifications.data?.nextCursor ||
                  notifications.isFetching
                }
                onSelect={(event) => {
                  event.preventDefault();

                  const next =
                    notifications.data?.nextCursor;

                  if (next) {
                    setCursors((previous) => [
                      ...previous,
                      next,
                    ]);
                  }
                }}
              >
                Next
                <ChevronRight className="ml-1 h-4 w-4" />
              </DropdownMenuItem>
            </div>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
