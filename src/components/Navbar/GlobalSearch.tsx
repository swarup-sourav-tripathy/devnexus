"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { useRouter } from "next/navigation";

import {
  ArrowRight,
  Clock3,
  Loader2,
  Search,
  X,
} from "lucide-react";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/providers/auth-provider";
import { useSearch } from "@/hooks/queries/useSearch";
import { cn } from "@/lib/utils";
import {
  getExactHashtag,
  getSearchHref,
  getSearchResultHref,
  SearchHighlight,
  searchContentStyles,
} from "@/components/Search/SearchPresentation";

import type { SearchResult } from "@/types/api";

const RECENT_LIMIT = 6;
const SUGGESTION_LIMIT = 5;
const DEBOUNCE_MS = 400;
const MIN_SUGGESTION_LENGTH = 2;

type SearchOption =
  | { key: string; type: "recent"; query: string }
  | { key: string; type: "submit"; query: string }
  | { key: string; type: "result"; result: SearchResult };

function historyKey(userId: string) {
  return `devnexus:recent-searches:${userId}`;
}

function normalizeRecent(value: unknown): string[] {
  if (!Array.isArray(value)) return [];

  const seen = new Set<string>();
  const recent: string[] = [];

  for (const item of value) {
    if (typeof item !== "string") continue;

    const query = item.trim();
    const key = query.toLowerCase();

    if (!query || query.length > 500 || query.includes("\u0000") || seen.has(key)) {
      continue;
    }

    seen.add(key);
    recent.push(query);

    if (recent.length === RECENT_LIMIT) break;
  }

  return recent;
}

function readHistory(userId?: string): string[] | null {
  if (!userId) return null;

  try {
    const stored = localStorage.getItem(historyKey(userId));
    return stored ? normalizeRecent(JSON.parse(stored)) : [];
  } catch {
    return null;
  }
}

function saveHistory(userId: string | undefined, recent: string[]) {
  if (!userId) return;

  try {
    if (recent.length) {
      localStorage.setItem(historyKey(userId), JSON.stringify(recent));
    } else {
      localStorage.removeItem(historyKey(userId));
    }
  } catch {
    // Search stays usable when browser storage is unavailable.
  }
}

function SearchBox({ userId }: { userId?: string }) {
  const router = useRouter();
  const rootRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [recent, setRecent] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [activeKey, setActiveKey] = useState<string | null>(null);

  const value = query.trim();
  const tag = getExactHashtag(value);
  const eligible = Boolean(userId) && open && value.length >= MIN_SUGGESTION_LENGTH;
  const suggestionsEnabled = eligible && debounced === value;

  const suggestions = useSearch(
    {
      q: debounced,
      mode: "keyword",
      contentType: "all",
      limit: SUGGESTION_LIMIT,
    },
    suggestionsEnabled,
  );

  useEffect(() => {
    if (!eligible) return;

    const timer = window.setTimeout(() => setDebounced(value), DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [eligible, value]);

  // Close on clicks outside the search, including other community navigation.
  useEffect(() => {
    if (!open) return;

    function handleOutside(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !rootRef.current?.contains(event.target)
      ) {
        setOpen(false);
        setActiveKey(null);
      }
    }

    document.addEventListener("pointerdown", handleOutside);
    return () => document.removeEventListener("pointerdown", handleOutside);
  }, [open]);

  // Do not steal Ctrl/Cmd+K from the rich-text editor or another text field.
  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      if (
        event.key.toLowerCase() !== "k" ||
        !(event.ctrlKey || event.metaKey) ||
        event.altKey ||
        event.shiftKey ||
        event.repeat
      ) return;

      const target = event.target;

      if (
        target instanceof HTMLElement &&
        target !== inputRef.current &&
        (target.isContentEditable ||
          target.closest("input, textarea, select, [contenteditable=true], [role=textbox]"))
      ) return;

      event.preventDefault();

      const history = readHistory(userId);
      if (history !== null) setRecent(history);

      setOpen(true);
      setActiveKey(null);
      inputRef.current?.focus();
      inputRef.current?.select();
    }

    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, [userId]);

  const options: SearchOption[] = value
    ? [
        ...(suggestionsEnabled
          ? (suggestions.data?.items ?? []).map((result) => ({
              key: `result:${result.targetType}:${result.targetId}`,
              type: "result" as const,
              result,
            }))
          : []),
        { key: `submit:${value}`, type: "submit", query: value },
      ]
    : recent.map((item) => ({
        key: `recent:${item.toLowerCase()}`,
        type: "recent",
        query: item,
      }));

  const activeIndex = options.findIndex((option) => option.key === activeKey);

  function openSearch() {
    const history = readHistory(userId);

    if (history !== null) {
      setRecent(history);
    }

    setOpen(true);
  }

  function closeSearch() {
    setOpen(false);
    setActiveKey(null);
  }

  function recordSearch(searchQuery: string) {
    if (!userId) return;

    const existing = readHistory(userId) ?? recent;
    const next = normalizeRecent([searchQuery, ...existing]);

    saveHistory(userId, next);
    setRecent(next);
  }

  function clearRecent() {
    saveHistory(userId, []);
    setRecent([]);
    setActiveKey(null);
    inputRef.current?.focus();
  }

  function navigate(searchQuery: string, href: string) {
    const next = searchQuery.trim();

    if (!next || next.length > 500 || next.includes("\u0000")) return;

    recordSearch(next);
    setQuery(next);
    closeSearch();
    inputRef.current?.blur();
    router.push(href);
  }

  function chooseOption(option: SearchOption) {
    if (option.type === "result") {
      navigate(value, getSearchResultHref(option.result));
    } else {
      navigate(option.query, getSearchHref(option.query));
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (value) {
      navigate(value, getSearchHref(value));
    }
  }

  function moveSelection(direction: 1 | -1) {
    if (!open) openSearch();
    if (!options.length) return;

    const nextIndex = activeIndex < 0
      ? direction === 1 ? 0 : options.length - 1
      : (activeIndex + direction + options.length) % options.length;

    setActiveKey(options[nextIndex].key);

    document.getElementById(`${listId}-option-${nextIndex}`)?.scrollIntoView({
      block: "nearest",
    });
  }

  function handleInputKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      moveSelection(1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      moveSelection(-1);
    } else if (event.key === "Enter" && open && activeIndex >= 0) {
      event.preventDefault();
      chooseOption(options[activeIndex]);
    } else if (event.key === "Escape" && open) {
      event.preventDefault();
      event.stopPropagation();
      closeSearch();
    }
    // Plain Enter falls through to the form's normal search submission.
  }

  const hasSuggestions = suggestionsEnabled && Boolean(suggestions.data?.items.length);
  const loading = suggestionsEnabled && suggestions.isPending;
  const suggestionError = suggestionsEnabled && suggestions.isError;
  const noMatches = suggestionsEnabled && suggestions.isSuccess && !hasSuggestions;

  return (
    <form
      ref={rootRef}
      role="search"
      aria-label="Community search"
      onSubmit={handleSubmit}
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) {
          closeSearch();
        }
      }}
      className="relative w-full"
    >
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />

        <Input
          ref={inputRef}
          type="search"
          name="q"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActiveKey(null);
            setOpen(true);
          }}
          onFocus={openSearch}
          onKeyDown={handleInputKeyDown}
          placeholder="Search the community..."
          role="combobox"
          aria-label="Search the community"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-activedescendant={open && activeIndex >= 0
            ? `${listId}-option-${activeIndex}`
            : undefined}
          autoComplete="off"
          enterKeyHint="search"
          spellCheck={false}
          maxLength={500}
          className="h-10 rounded-lg bg-muted/30 pl-10 pr-20 transition-colors focus-visible:bg-background [&::-webkit-search-cancel-button]:appearance-none"
        />

        {query ? (
          <div className="absolute right-1 top-1 flex items-center gap-0.5">
            <Button
              type="button"
              size="icon"
              variant="ghost"
              aria-label="Clear search"
              className="h-8 w-8 rounded-md text-muted-foreground"
              onClick={() => {
                setQuery("");
                setActiveKey(null);
                openSearch();
                inputRef.current?.focus();
              }}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </Button>
            <Button
              type="submit"
              size="icon"
              variant="ghost"
              disabled={!value}
              aria-label="Search"
              className="h-8 w-8 rounded-md text-primary"
            >
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        ) : (
          <kbd
            className="pointer-events-none absolute right-2 top-1/2 hidden -translate-y-1/2 rounded border bg-background px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground sm:inline-flex"
            aria-hidden="true"
          >
            Ctrl K
          </kbd>
        )}
      </div>

      {open && (
        <div className="absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-xl border bg-popover text-popover-foreground shadow-xl">
          {!value && (
            <div className="flex items-center justify-between gap-3 px-4 py-2.5">
              <p className="text-xs font-medium text-muted-foreground">
                Recent searches
              </p>

              {recent.length > 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={clearRecent}
                  className="h-7 px-2 text-xs text-muted-foreground"
                >
                  Clear
                </Button>
              )}
            </div>
          )}

          {!!value && (
            <div className="flex items-center justify-between gap-2 border-b px-4 py-3">
              <p className="text-xs font-medium text-muted-foreground">
                {tag ? "Tagged content" : "Search suggestions"}
              </p>
              {suggestionsEnabled && suggestions.isFetching && (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" aria-label="Searching" />
              )}
            </div>
          )}

          {loading && (
            <div role="status" className="space-y-3 px-4 py-4">
              <span className="sr-only">Searching...</span>
              {[0, 1].map((key) => (
                <div key={key} className="flex items-center gap-3" aria-hidden="true">
                  <div className="h-9 w-9 shrink-0 rounded-lg bg-muted motion-safe:animate-pulse" />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="h-3 w-4/5 rounded bg-muted motion-safe:animate-pulse" />
                    <div className="h-2.5 w-1/3 rounded bg-muted motion-safe:animate-pulse" />
                  </div>
                </div>
              ))}
            </div>
          )}

          <ul
            id={listId}
            role="listbox"
            aria-label={value ? "Search suggestions" : "Recent searches"}
            className="max-h-[min(24rem,55dvh)] overflow-y-auto overscroll-contain p-1.5"
          >
            {options.map((option, index) => (
              <li
                key={option.key}
                id={`${listId}-option-${index}`}
                role="option"
                aria-selected={option.key === activeKey}
                tabIndex={-1}
                onMouseDown={(event) => event.preventDefault()}
                onPointerMove={() => setActiveKey(option.key)}
                onClick={() => chooseOption(option)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    chooseOption(option);
                  }
                }}
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-md px-3 py-2.5 text-sm",
                  option.key === activeKey
                    ? "bg-accent text-accent-foreground"
                    : "hover:bg-muted/60",
                  option.type === "submit" && "mt-1 border-t font-medium text-primary",
                )}
              >
                {option.type === "result" ? (
                  <>
                    {(() => {
                      const style = searchContentStyles[option.result.contentType];
                      const Icon = style.icon;

                      return (
                        <div className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg", style.color)}>
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </div>
                      );
                    })()}
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 break-words text-sm font-medium">
                        <SearchHighlight text={option.result.title} query={value} />
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {option.result.matchedAnswerId
                          ? "Matching answer"
                          : searchContentStyles[option.result.contentType].label}
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  </>
                ) : (
                  <>
                    {option.type === "recent" ? (
                      <Clock3 className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    ) : (
                      <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
                    )}
                    <span className="min-w-0 flex-1 truncate">
                      {option.type === "submit"
                        ? `Search for “${option.query}”`
                        : option.query}
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </>
                )}
              </li>
            ))}
          </ul>

          {!value && recent.length === 0 && (
            <p className="px-4 pb-4 text-sm text-muted-foreground">
              Search for a question, discussion or technology tag.
            </p>
          )}

          {!!value && value.length < MIN_SUGGESTION_LENGTH && (
            <p className="border-t px-4 py-2.5 text-xs text-muted-foreground">
              Type another character for suggestions, or press Enter to search.
            </p>
          )}

          {suggestionError && (
            <p className="border-t px-4 py-2.5 text-xs text-muted-foreground" role="status">
              Suggestions unavailable. You can still submit your search.
            </p>
          )}

          {noMatches && (
            <p className="border-t px-4 py-2.5 text-xs text-muted-foreground" role="status">
              No suggestions found.
            </p>
          )}

          {options.length > 0 && (
            <div className="hidden items-center justify-between gap-3 border-t px-4 py-2 text-[11px] text-muted-foreground sm:flex">
              <span>↑ ↓ Navigate</span>
              <span>Enter to open · Esc to close</span>
            </div>
          )}
        </div>
      )}
    </form>
  );
}

export default function GlobalSearch() {
  const { user, isReady } = useAuth();
  const userId = isReady ? user?.id : undefined;

  // Remount when accounts change so query text and history cannot leak between users.
  return <SearchBox key={userId ?? "guest"} userId={userId} />;
}
