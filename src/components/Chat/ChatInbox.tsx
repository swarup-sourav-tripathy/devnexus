"use client";

import {
  useEffect,
  useState,
} from "react";

import Link from "next/link";

import {
  Loader2,
  MessageCircle,
  Search,
  SquarePen,
} from "lucide-react";

import {
  ChannelPaginator,
  type Channel,
  type StreamChat,
} from "stream-chat";

import { useChat } from "@/providers/chat-provider";
import { useStreamState } from "@/hooks/use-stream-state";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import {
  Avatar,
  AvatarImage,
  AvatarFallback,
} from "@/components/ui/avatar";

import { cn } from "@/lib/utils";

import ConversationPanel from "./ConversationPanel";

function ConversationItem({
  channel,
  userId,
  active,
  search,
}: {
  channel: Channel;
  userId: string;
  active: boolean;
  search: string;
}) {
  const state = useStreamState(channel.state);

  const { latestMessage } = useStreamState(
    channel.messagePaginator.aggregateState,
  );

  const member = Object.values(state.members)
    .find(
      (member) =>
        (member.user?.id ?? member.user_id) !== userId,
    );

  const peer = member?.user;
  const name = peer?.name ?? "Developer";

  const unread = channel.state.unreadCount;

  if (
    search &&
    !name.toLowerCase().includes(search.toLowerCase())
  ) {
    return null;
  }

  return (
    <Link
      href={`/messages?channel=${encodeURIComponent(
        channel.id!,
      )}`}
      className={cn(
        "flex items-center gap-3 rounded-xl border",
        "border-transparent p-3 transition-colors",
        active
          ? "border-primary/20 bg-primary/10"
          : "hover:bg-accent/60",
      )}
    >
      <div className="relative shrink-0">
        <Avatar className="h-11 w-11">
          <AvatarImage src={peer?.image ?? undefined} />

          <AvatarFallback className="bg-primary/10 text-primary">
            {name.slice(0, 2).toUpperCase()}
          </AvatarFallback>
        </Avatar>

        {peer?.online && (
          <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-card bg-green-500" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">
          {name}
        </p>

        <p
          className={cn(
            "truncate text-xs",
            unread > 0
              ? "font-medium text-foreground"
              : "text-muted-foreground",
          )}
        >
          {latestMessage?.text ?? "Start a conversation"}
        </p>
      </div>

      {unread > 0 && (
        <span className="rounded-full bg-primary px-2 py-0.5 text-xs text-primary-foreground">
          {unread > 99 ? "99+" : unread}
        </span>
      )}
    </Link>
  );
}

function ConnectedInbox({
  client,
  userId,
  channelId,
}: {
  client: StreamChat;
  userId: string;
  channelId?: string;
}) {
  const [search, setSearch] = useState("");

  const [paginator] = useState(
    () =>
      new ChannelPaginator({
        client,
        filters: {
          type: "messaging",
          members: { $in: [userId] },
          hidden: false,
        },
        sort: [
          { field: "last_message_at", direction: -1 },
        ],
        requestOptions: {
          message_limit: 1,
          member_limit: 2,
          presence: true,
        },
        paginatorOptions: {
          pageSize: 20,
        },
      }),
  );

  const { items, isLoading, hasMoreTail, lastQueryError } =
    useStreamState(paginator.state);

  useEffect(() => {
    client.channelManager.insertPaginator({
      paginator,
    });

    const unsubscribe =
      client.channelManager.registerSubscriptions();

    void paginator.toTail().catch(() => undefined);

    return () => {
      unsubscribe();
      client.channelManager.removePaginator(paginator);
    };
  }, [client, paginator]);

  const activeChannel = channelId
    ? client.channel("messaging", channelId)
    : null;

  return (
    <div className="flex h-[calc(100dvh-4rem)] min-h-0 flex-col overflow-hidden bg-card md:flex-row">
      <aside
        className={cn(
          "w-full min-h-0 shrink-0 flex-col border-r md:w-[300px] lg:w-[320px]",
          channelId ? "hidden md:flex" : "flex",
        )}
      >
        <div className="space-y-4 border-b p-4">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-semibold tracking-tight">
              Messages
            </h1>

            <Button
              variant="ghost"
              size="icon"
              aria-label="New conversation"
              asChild
            >
              <Link href="/users?mode=all">
                <SquarePen className="h-5 w-5" />
              </Link>
            </Button>
          </div>

          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />

            <Input
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Search conversations"
              className="h-10 bg-background pl-9"
            />
          </div>
        </div>

        <div className="min-h-0 flex-1 space-y-1 overflow-y-auto p-2">
          {items?.map((channel) => (
            <ConversationItem
              key={channel.cid}
              channel={channel}
              userId={userId}
              active={channel.id === channelId}
              search={search}
            />
          ))}

          {isLoading && (
            <Loader2 className="mx-auto my-5 h-5 w-5 animate-spin text-muted-foreground" />
          )}

          {lastQueryError && (
            <Button
              variant="ghost"
              className="w-full"
              onClick={() =>
                void paginator.reload().catch(() => undefined)
              }
            >
              Retry loading conversations
            </Button>
          )}

          {!isLoading &&
            !lastQueryError &&
            items?.length === 0 && (
              <div className="space-y-3 px-5 py-12 text-center">
                <MessageCircle className="mx-auto h-8 w-8 text-muted-foreground" />

                <p className="text-sm text-muted-foreground">
                  No conversations yet.
                </p>

                <Button variant="outline" asChild>
                  <Link href="/users?mode=all">
                    Find developers
                  </Link>
                </Button>
              </div>
            )}

          {hasMoreTail && !isLoading && (
            <Button
              variant="ghost"
              className="w-full"
              onClick={() =>
                void paginator.toTail().catch(() => undefined)
              }
            >
              Load more
            </Button>
          )}
        </div>
      </aside>

      {activeChannel ? (
        <ConversationPanel
          key={activeChannel.cid}
          client={client}
          channel={activeChannel}
          userId={userId}
        />
      ) : (
        <div className="hidden flex-1 items-center justify-center bg-background md:flex">
          <div className="space-y-3 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10">
              <MessageCircle className="h-8 w-8 text-primary" />
            </div>

            <h2 className="text-lg font-semibold">
              Your conversations
            </h2>

            <p className="text-sm text-muted-foreground">
              Select a conversation to start messaging.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ChatInbox({
  channelId,
}: {
  channelId?: string;
}) {
  const {
    client,
    status,
    userId,
    error,
    retry,
  } = useChat();

  if (status === "error") {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4">
        <p className="text-sm text-muted-foreground">
          {error}
        </p>

        <Button variant="outline" onClick={retry}>
          Try again
        </Button>
      </div>
    );
  }

  if (status === "idle") {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Button asChild>
          <Link href="/signin">Sign in to message developers</Link>
        </Button>
      </div>
    );
  }

  if (!client || !userId) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <ConnectedInbox
      key={userId}
      client={client}
      userId={userId}
      channelId={channelId}
    />
  );
}
