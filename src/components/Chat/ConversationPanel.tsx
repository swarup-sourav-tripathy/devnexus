"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";

import Link from "next/link";

import {
  ArrowLeft,
  ArrowDown,
  Check,
  CheckCheck,
  ExternalLink,
  Loader2,
  Send,
  X,
} from "lucide-react";

import {
  type Channel,
  type LocalMessage,
  type StreamChat,
} from "stream-chat";

import { useStreamState } from "@/hooks/use-stream-state";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

import {
  Avatar,
  AvatarImage,
  AvatarFallback,
} from "@/components/ui/avatar";

import { cn } from "@/lib/utils";
import MessageActions from "./MessageActions";
import MessageSearch from "./MessageSearch";
import ConversationActions from "./ConversationActions";
import TypingIndicator from "./TypingIndicator";

function safeUrl(value?: string | null) {
  if (!value) return null;

  try {
    const url = new URL(value);

    return ["http:", "https:"].includes(url.protocol)
      ? url.href
      : null;
  } catch {
    return null;
  }
}

function MessageText({ text }: { text: string }) {
  return (
    <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
      {text.split(/(https?:\/\/[^\s]+)/g).map(
        (part, index) => {
          const url = safeUrl(part);

          return url ? (
            <a
              key={index}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="break-all underline underline-offset-2"
            >
              {part}
            </a>
          ) : (
            <span key={index}>{part}</span>
          );
        },
      )}
    </p>
  );
}

function LinkPreviews({
  message,
}: {
  message: LocalMessage;
}) {
  return (
    <>
      {message.attachments?.map((attachment, index) => {
        const url = safeUrl(
          attachment.title_link ??
          attachment.og_scrape_url,
        );

        if (!url || !attachment.title) return null;

        return (
          <a
            key={index}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 block overflow-hidden rounded-lg border border-border bg-card text-card-foreground transition-colors hover:bg-accent/30"
          >
            <div className="space-y-1 p-3">
              <div className="flex items-start justify-between gap-2">
                <p className="line-clamp-2 text-sm font-semibold">
                  {attachment.title}
                </p>

                <ExternalLink className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              </div>

              {attachment.text && (
                <p className="line-clamp-2 text-xs text-muted-foreground">
                  {attachment.text}
                </p>
              )}

              <p className="text-[11px] text-primary">
                {new URL(url).hostname}
              </p>
            </div>
          </a>
        );
      })}
    </>
  );
}

export default function ConversationPanel({
  client,
  channel,
  userId,
}: {
  client: StreamChat;
  channel: Channel;
  userId: string;
}) {
  const state = useStreamState(channel.state);

  const {
    items,
    hasMoreTail,
    isLoading,
  } = useStreamState(
    channel.messagePaginator.state,
  );

  const { signal: focusSignal } = useStreamState(
    channel.messagePaginator.messageFocusSignal,
  );

  const { isHealthy } = useStreamState(
    client.wsConnection.state,
  );

  const { userIds: blockedUserIds } = useStreamState(
    client.blockedUsers,
  );

  useStreamState(
    channel.messageReceiptsTracker.snapshotStore,
  );

  const messages = items ?? [];

  const [ready, setReady] = useState(false);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const [replyTo, setReplyTo] =
    useState<LocalMessage | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const bottomRef = useRef(true);
  const focusedTokenRef = useRef<unknown>(null);

  const peer = Object.values(state.members)
    .find(
      (member) =>
        (member.user?.id ?? member.user_id) !== userId,
    )?.user;

  const peerName = peer?.name ?? "Developer";

  const isPeerBlocked = Boolean(
    peer && blockedUserIds.includes(peer.id),
  );

  const isTyping = Object.keys(state.typing).some(
    (id) => id !== userId,
  );

  const lastMessageId =
    messages[messages.length - 1]?.id;

  useEffect(() => {
    let cancelled = false;

    const release = channel.activate();

    channel
      .watch({ presence: true })
      .then(() => {
        if (!cancelled) setReady(true);
      })
      .catch(() => {
        if (!cancelled) {
          setError("Unable to open this conversation.");
        }
      });

    return () => {
      cancelled = true;

      void channel.stopTyping().catch(() => undefined);

      release();
    };
  }, [channel]);

  useEffect(() => {
    const element = scrollRef.current;

    if (element && bottomRef.current) {
      element.scrollTop = element.scrollHeight;
    }

    if (
      ready &&
      bottomRef.current &&
      document.visibilityState === "visible" &&
      channel.messagePaginator.isActiveIntervalAtHead &&
      channel.readEventsEnabled
    ) {
      void channel.markReadViaReporter().catch(
        () => undefined,
      );
    }
  }, [channel, lastMessageId, ready]);

  useEffect(() => {
    if (
      !focusSignal ||
      focusedTokenRef.current === focusSignal.token
    ) {
      return;
    }

    const element = document.getElementById(
      `chat-message-${focusSignal.messageId}`,
    );

    if (!element) return;

    focusedTokenRef.current = focusSignal.token;

    element.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });

    channel.messagePaginator.scheduleMessageFocusSignalClear({
      token: focusSignal.token,
    });
  }, [channel, focusSignal, messages]);

  function handleScroll() {
    const element = scrollRef.current;
    if (!element) return;

    bottomRef.current =
      element.scrollHeight -
        element.scrollTop -
        element.clientHeight <
      80;

    if (
      ready &&
      bottomRef.current &&
      document.visibilityState === "visible" &&
      channel.messagePaginator.isActiveIntervalAtHead &&
      channel.readEventsEnabled &&
      channel.state.unreadCount > 0
    ) {
      void channel.markReadViaReporter().catch(
        () => undefined,
      );
    }
  }

  async function jumpToMessage(messageId: string) {
    bottomRef.current = false;

    channel.messagePaginator.setViewingLive(false);

    try {
      const success =
        await channel.messagePaginator.jumpToMessage(
        messageId,
      );

      if (!success) {
        setError("Unable to locate this message.");
      }
    } catch {
      setError("Unable to locate this message.");
    }
  }

  async function jumpToLatest() {
    try {
      const success =
        await channel.messagePaginator.jumpToTheLatestMessage();

      if (!success) {
        setError("Unable to load the latest messages.");
        return;
      }

      bottomRef.current = true;

      requestAnimationFrame(() => {
        const element = scrollRef.current;

        if (element) {
          element.scrollTop = element.scrollHeight;
        }
      });
    } catch {
      setError("Unable to load the latest messages.");
    }
  }

  async function sendMessage(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    const content = text.trim();

    if (
      !content ||
      content.length > 5000 ||
      !ready ||
      !isHealthy ||
      isPeerBlocked ||
      sending
    ) {
      return;
    }

    setSending(true);
    setError("");

    try {
      await channel.sendMessage({
        message: {
          text: content,
          ...(replyTo
            ? { quoted_message_id: replyTo.id }
            : {}),
        },
      });

      setText("");
      setReplyTo(null);
      bottomRef.current = true;

      void channel.stopTyping().catch(() => undefined);
    } catch {
      setError("Message could not be sent. Try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="flex min-h-0 min-w-0 flex-1 flex-col bg-background">
      <header className="flex h-[73px] shrink-0 items-center gap-3 border-b bg-card px-4">
        <Button
          variant="ghost"
          size="icon"
          className="md:hidden"
          asChild
        >
          <Link href="/messages" aria-label="Back to conversations">
            <ArrowLeft className="h-5 w-5" />
          </Link>
        </Button>

        <Avatar className="h-10 w-10">
          <AvatarImage src={peer?.image ?? undefined} />

          <AvatarFallback className="bg-primary/10 text-primary">
            {peerName.slice(0, 2).toUpperCase()}
          </AvatarFallback>
        </Avatar>

        <div className="min-w-0 flex-1">
          {peer?.id ? (
            <Link
              href={`/users/${peer.id}`}
              className="block truncate font-semibold hover:text-primary"
            >
              {peerName}
            </Link>
          ) : (
            <p className="font-semibold">{peerName}</p>
          )}

          <p
            className={cn(
              "text-xs",
              isTyping || peer?.online
                ? "text-primary"
                : "text-muted-foreground",
            )}
          >
            {isTyping
              ? "Typing..."
              : peer?.online
                ? "Online"
                : "Offline"}
          </p>
        </div>

        <MessageSearch
          client={client}
          cid={channel.cid}
          userId={userId}
          onSelect={(messageId) => {
            void jumpToMessage(messageId);
          }}
        />

        {ready && peer && (
          <ConversationActions
            client={client}
            channel={channel}
            peerId={peer.id}
            peerName={peer.name ?? "Developer"}
            online={Boolean(isHealthy)}
          />
        )}
      </header>

      {!isHealthy && (
        <div className="border-b bg-muted px-4 py-2 text-center text-xs text-muted-foreground">
          Reconnecting to messaging...
        </div>
      )}

      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-6 sm:px-6"
      >
        {!ready && !error && (
          <Loader2 className="mx-auto mt-10 h-6 w-6 animate-spin text-primary" />
        )}

        {ready && hasMoreTail && (
          <div className="text-center">
            <Button
              variant="outline"
              size="sm"
              disabled={isLoading}
              onClick={() => {
                bottomRef.current = false;

                void channel.messagePaginator
                  .toTail()
                  .catch(() =>
                    setError("Unable to load older messages."),
                  );
              }}
            >
              {isLoading ? "Loading..." : "Load older messages"}
            </Button>
          </div>
        )}

        {ready && messages.length === 0 && (
          <p className="py-10 text-center text-sm text-muted-foreground">
            This is the beginning of your conversation.
          </p>
        )}

        {messages.map((message) => {
          const own =
            (message.user?.id ?? message.user_id) === userId;

          const deleted =
            message.type === "deleted" ||
            Boolean(message.deleted_at);

          const receipt = {
            msgId: message.id,
            timestamp: message.created_at,
          };

          const read =
            channel.messageReceiptsTracker
              .isReadByOthers(receipt);

          const delivered =
            channel.messageReceiptsTracker
              .isDeliveredToOthers(receipt);

          return (
            <div
              id={`chat-message-${message.id}`}
              key={message.id}
              className={cn(
                "group flex flex-col gap-1",
                own ? "items-end" : "items-start",
              )}
            >
              <div
                className={cn(
                  "min-w-0 max-w-[82%] rounded-2xl px-3.5 py-2.5 sm:max-w-[72%]",
                  own
                    ? "rounded-br-sm bg-primary text-primary-foreground"
                    : "rounded-bl-sm border bg-card text-card-foreground",
                  focusSignal?.messageId === message.id &&
                    "ring-2 ring-primary/60 ring-offset-2 ring-offset-background",
                )}
              >
                {deleted ? (
                  <p className="text-sm italic opacity-70">
                    This message was deleted
                  </p>
                ) : (
                  <>
                    {message.quoted_message && (
                      <button
                        type="button"
                        onClick={() =>
                          void jumpToMessage(
                            message.quoted_message!.id,
                          )
                        }
                        className={cn(
                          "mb-2 block w-full rounded-md border-l-2 p-2 text-left",
                          own
                            ? "border-primary-foreground/60 bg-primary-foreground/10"
                            : "border-primary bg-muted",
                        )}
                      >
                        <p className="text-xs font-semibold">
                          {message.quoted_message.user?.name ??
                            "Message"}
                        </p>

                        <p className="line-clamp-2 text-xs opacity-80">
                          {message.quoted_message.text ??
                            "Original message"}
                        </p>
                      </button>
                    )}

                    <MessageText text={message.text ?? ""} />

                    <LinkPreviews message={message} />
                  </>
                )}

                <div className="mt-1.5 flex items-center justify-end gap-1 text-[10px] opacity-80">
                  {message.created_at
                    ? new Date(
                        message.created_at / 1_000_000,
                      ).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    : ""}

                  {!deleted && message.message_text_updated_at && (
                    <span className="text-[10px] opacity-70">
                      Edited
                    </span>
                  )}

                  {own && !deleted && (
                    read || delivered ? (
                      <CheckCheck
                        className={cn(
                          "h-3.5 w-3.5",
                          read && "text-cyan-300",
                        )}
                        aria-label={read ? "Read" : "Delivered"}
                      />
                    ) : (
                      <Check
                        className="h-3.5 w-3.5"
                        aria-label="Sent"
                      />
                    )
                  )}
                </div>
              </div>

              {!deleted && (
                <MessageActions
                  client={client}
                  channel={channel}
                  message={message}
                  own={own}
                  online={Boolean(isHealthy)}
                  onReply={() => {
                    setReplyTo(message);
                    inputRef.current?.focus();
                  }}
                />
              )}
            </div>
          );
        })}

        {isTyping && <TypingIndicator />}
      </div>

      <div className="shrink-0 border-t bg-card p-3 sm:p-4">
        {error && (
          <div
            role="alert"
            className="mb-3 text-xs text-destructive"
          >
            {error}
          </div>
        )}

        {replyTo && (
          <div className="mb-2 flex items-center gap-3 rounded-lg border-l-4 border-primary bg-muted p-3">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-primary">
                Replying to {replyTo.user?.name ?? "message"}
              </p>

              <p className="truncate text-xs text-muted-foreground">
                {replyTo.text}
              </p>
            </div>

            <Button
              variant="ghost"
              size="icon"
              aria-label="Cancel reply"
              onClick={() => setReplyTo(null)}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        )}

        {!channel.messagePaginator.isActiveIntervalAtHead && (
          <div className="flex justify-center py-2">
            <Button
              variant="outline"
              size="sm"
              className="rounded-full shadow-sm"
              onClick={() => void jumpToLatest()}
            >
              <ArrowDown className="mr-2 h-4 w-4" />
              Latest messages
            </Button>
          </div>
        )}

        <form
          onSubmit={sendMessage}
          className="flex items-end gap-2"
        >
          <Textarea
            ref={inputRef}
            value={text}
            maxLength={5000}
            rows={1}
            disabled={!ready || sending || isPeerBlocked}
            placeholder="Write a message..."
            className="min-h-11 flex-1 resize-none rounded-xl bg-background"
            onChange={(event) => {
              setText(event.target.value);

              void channel.keystroke().catch(
                () => undefined,
              );
            }}
            onKeyDown={(event) => {
              if (
                event.key === "Enter" &&
                !event.shiftKey &&
                !event.nativeEvent.isComposing
              ) {
                event.preventDefault();

                event.currentTarget.form?.requestSubmit();
              }
            }}
          />

          <Button
            type="submit"
            size="icon"
            disabled={
              !text.trim() ||
              sending ||
              !ready ||
              !isHealthy ||
              isPeerBlocked
            }
            aria-label="Send message"
            className="h-11 w-11 shrink-0 rounded-xl"
          >
            {sending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </Button>
        </form>
      </div>
    </section>
  );
}
