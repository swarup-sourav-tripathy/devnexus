"use client";

import { useEffect, useRef, useState } from "react";
import type { StreamChat } from "stream-chat";
import { Search, Loader2, MessageCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface SearchHit {
  id: string;
  name: string;
  text: string;
  date: string;
}

interface MessageSearchProps {
  client: StreamChat;
  cid: string;
  userId: string;
  onSelect: (messageId: string) => void;
}

function formatDate(value?: string | number | Date) {
  if (!value) return "";

  const date =
    typeof value === "number"
      ? new Date(value > 1e16 ? value / 1e6 : value)
      : new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function SearchContent({
  client,
  cid,
  userId,
  onSelect,
}: MessageSearchProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchHit[]>([]);
  const [next, setNext] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");

  const requestId = useRef(0);
  const keyword = query.trim();

  useEffect(() => {
    const id = ++requestId.current;

    setResults([]);
    setNext(null);
    setError("");
    setLoadingMore(false);

    if (keyword.length < 2) {
      setLoading(false);
      return;
    }

    setLoading(true);

    const timer = setTimeout(async () => {
      try {
        const response = await client.search({
          payload: {
            filter_conditions: {
              cid,
              members: { $in: [userId] },
            },
            query: keyword,
            limit: 20,
          },
        });

        if (id !== requestId.current) return;

        setResults(
          (response.results ?? []).flatMap(({ message }) => {
            if (!message) return [];

            return [{
              id: message.id,
              name:
                message.user?.id === userId
                  ? "You"
                  : message.user?.name ?? "Developer",
              text: message.text ?? "",
              date: formatDate(message.created_at),
            }];
          }),
        );

        setNext(response.next ?? null);
      } catch {
        if (id === requestId.current) {
          setError("Unable to search messages.");
        }
      } finally {
        if (id === requestId.current) {
          setLoading(false);
        }
      }
    }, 400);

    return () => {
      clearTimeout(timer);
      requestId.current++;
    };
  }, [client, cid, userId, keyword]);

  async function loadMore() {
    if (!next || loading || loadingMore) return;

    const id = requestId.current;

    setLoadingMore(true);
    setError("");

    try {
      const response = await client.search({
        payload: {
          filter_conditions: {
            cid,
            members: { $in: [userId] },
          },
          query: keyword,
          limit: 20,
          next,
        },
      });

      if (id !== requestId.current) return;

      const incoming = (response.results ?? []).flatMap(
        ({ message }) => {
          if (!message) return [];

          return [{
            id: message.id,
            name:
              message.user?.id === userId
                ? "You"
                : message.user?.name ?? "Developer",
            text: message.text ?? "",
            date: formatDate(message.created_at),
          }];
        },
      );

      setResults((previous) => {
        const existing = new Set(
          previous.map((message) => message.id),
        );

        return [
          ...previous,
          ...incoming.filter(
            (message) => !existing.has(message.id),
          ),
        ];
      });

      setNext(response.next ?? null);
    } catch {
      if (id === requestId.current) {
        setError("Unable to load more results.");
      }
    } finally {
      if (id === requestId.current) {
        setLoadingMore(false);
      }
    }
  }

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

        <Input
          autoFocus
          value={query}
          maxLength={200}
          onChange={(event) => {
            requestId.current++;
            setQuery(event.target.value);
          }}
          placeholder="Search messages..."
          className="pl-9"
        />
      </div>

      <div className="max-h-[50vh] min-h-36 overflow-y-auto">
        {loading ? (
          <div className="flex justify-center py-10">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
          </div>
        ) : keyword.length < 2 ? (
          <div className="flex flex-col items-center gap-2 py-10 text-muted-foreground">
            <MessageCircle className="h-7 w-7" />

            <p className="text-sm">
              Enter at least 2 characters to search.
            </p>
          </div>
        ) : !results.length && !error ? (
          <p className="py-10 text-center text-sm text-muted-foreground">
            No matching messages found.
          </p>
        ) : (
          <div className="divide-y divide-border">
            {results.map((message) => (
              <button
                key={message.id}
                type="button"
                onClick={() => onSelect(message.id)}
                className="w-full space-y-1 rounded-md px-3 py-3 text-left transition-colors hover:bg-accent"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-medium">
                    {message.name}
                  </span>

                  <span className="shrink-0 text-xs text-muted-foreground">
                    {message.date}
                  </span>
                </div>

                <p className="line-clamp-2 break-words text-sm text-muted-foreground">
                  {message.text}
                </p>
              </button>
            ))}
          </div>
        )}

        {error && (
          <p role="alert" className="py-3 text-sm text-destructive">
            {error}
          </p>
        )}

        {next && !loading && (
          <Button
            variant="ghost"
            className="mt-2 w-full"
            disabled={loadingMore}
            onClick={() => void loadMore()}
          >
            {loadingMore ? "Loading..." : "Load more"}
          </Button>
        )}
      </div>
    </div>
  );
}

export default function MessageSearch(
  props: MessageSearchProps,
) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Search conversation"
          title="Search conversation"
        >
          <Search className="h-5 w-5" />
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Search conversation</DialogTitle>
        </DialogHeader>

        {open && (
          <SearchContent
            {...props}
            onSelect={(messageId) => {
              setOpen(false);
              props.onSelect(messageId);
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
