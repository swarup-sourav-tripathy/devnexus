"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { StreamChat } from "stream-chat";

import { useAuth } from "./auth-provider";
import { getChatToken } from "@/services/chat.service";

type ChatStatus =
  | "idle"
  | "connecting"
  | "ready"
  | "error";

interface ChatContextValue {
  client: StreamChat | null;
  userId: string | null;
  status: ChatStatus;
  unreadCount: number;
  error: string | null;
  retry: () => void;
}

interface ChatSession {
  userId: string;
  attempt: number;
  client: StreamChat | null;
  status: ChatStatus;
  unreadCount: number;
  error: string | null;
}

const ChatContext =
  createContext<ChatContextValue | null>(null);

export function ChatProvider({
  children,
}: {
  children: ReactNode;
}) {
  const { user, isReady } = useAuth();

  const userId = user?.email_confirmed_at
    ? user.id
    : null;

  const [session, setSession] =
    useState<ChatSession | null>(null);

  const [attempt, setAttempt] = useState(0);

  const queue = useRef<Promise<void>>(
    Promise.resolve(),
  );

  const retry = useCallback(() => {
    setAttempt((value) => value + 1);
  }, []);

  useEffect(() => {
    if (!isReady || !userId) return;

    const controller = new AbortController();

    let instance: StreamChat | null = null;

    let unsubscribe: (() => void) | undefined;

    async function disconnect() {
      unsubscribe?.();
      unsubscribe = undefined;

      const client = instance;
      instance = null;

      if (client) {
        await client.disconnectUser();
      }
    }

    async function connect() {
      if (controller.signal.aborted) return;

      setSession({
        userId: userId!,
        attempt,
        client: null,
        status: "connecting",
        unreadCount: 0,
        error: null,
      });

      try {
        const initial = await getChatToken(
          controller.signal,
        );

        if (controller.signal.aborted) return;

        if (initial.userId !== userId) {
          throw new Error("Chat account mismatch");
        }

        const client = new StreamChat(initial.apiKey);

        instance = client;

        let initialToken: string | null = initial.token;

        let latestUnread: number | undefined;

        const tokenProvider = async () => {
          if (controller.signal.aborted) {
            throw new Error("Chat session closed");
          }

          if (initialToken) {
            const token = initialToken;
            initialToken = null;
            return token;
          }

          const refreshed = await getChatToken(
            controller.signal,
          );

          if (
            controller.signal.aborted ||
            refreshed.userId !== userId ||
            refreshed.apiKey !== initial.apiKey
          ) {
            throw new Error("Chat account mismatch");
          }

          return refreshed.token;
        };

        function updateUnread(count: number) {
          if (controller.signal.aborted) return;

          latestUnread = Math.max(0, count);

          setSession((current) =>
            current?.client === client
              ? {
                  ...current,
                  unreadCount: latestUnread!,
                }
              : current,
          );
        }

        const listener = client.on((event) => {
          if (
            "total_unread_count" in event &&
            typeof event.total_unread_count === "number"
          ) {
            updateUnread(event.total_unread_count);
          }
        });

        unsubscribe = () => listener.unsubscribe();

        const response = await client.connectUser(
          { id: userId! },
          tokenProvider,
        );

        if (controller.signal.aborted) return;

        setSession({
          userId: userId!,
          attempt,
          client,
          status: "ready",
          unreadCount:
            latestUnread ??
            response?.me?.total_unread_count ??
            0,
          error: null,
        });
      } catch {
        await disconnect().catch(() => undefined);

        if (!controller.signal.aborted) {
          setSession({
            userId: userId!,
            attempt,
            client: null,
            status: "error",
            unreadCount: 0,
            error: "Unable to connect to messaging.",
          });
        }
      }
    }

    queue.current = queue.current
      .catch(() => undefined)
      .then(connect);

    return () => {
      controller.abort();

      queue.current = queue.current
        .catch(() => undefined)
        .then(disconnect)
        .catch(() => undefined);
    };
  }, [userId, isReady, attempt]);

  const current =
    session?.userId === userId &&
    session?.attempt === attempt
      ? session
      : null;

  return (
    <ChatContext.Provider
      value={{
        client: current?.client ?? null,
        userId,
        status:
          current?.status ??
          (userId || !isReady
            ? "connecting"
            : "idle"),
        unreadCount: current?.unreadCount ?? 0,
        error: current?.error ?? null,
        retry,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
}

export function useChat() {
  const context = useContext(ChatContext);

  if (!context) {
    throw new Error("useChat requires ChatProvider");
  }

  return context;
}
