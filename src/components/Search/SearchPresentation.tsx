import { Fragment } from "react";
import {
  CircleHelp,
  Lightbulb,
  MessagesSquare,
} from "lucide-react";

import type { SearchResult } from "@/types/api";
import { tagSchema } from "@/validation/common.validation";

export const searchContentStyles = {
  doubt: {
    label: "Doubt",
    icon: CircleHelp,
    color: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  },
  discussion: {
    label: "Discussion",
    icon: MessagesSquare,
    color: "bg-blue-500/10 text-blue-700 dark:text-blue-400",
  },
  suggestion: {
    label: "Suggestion",
    icon: Lightbulb,
    color: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  },
} as const;

export function getSearchHref(query: string) {
  return `/search?${new URLSearchParams({ q: query.trim() }).toString()}`;
}

export function getSearchResultHref(result: SearchResult) {
  const id = encodeURIComponent(result.targetId);

  if (result.targetType === "post") {
    return `/posts/${id}`;
  }

  if (result.matchedAnswerId) {
    const answerId = encodeURIComponent(result.matchedAnswerId);

    // Include the answer parameter so the detail page can load a paginated answer.
    return `/questions/${id}?answer=${answerId}#answer-${answerId}`;
  }

  return `/questions/${id}`;
}

export function getExactHashtag(query: string): string | null {
  const value = query.trim();

  if (!value.startsWith("#")) return null;

  const parsed = tagSchema.safeParse(value.slice(1));

  return parsed.success ? parsed.data : null;
}

function getHighlightTerms(query: string): string[] {
  const tag = getExactHashtag(query);

  if (tag) {
    return [`#${tag}`, tag];
  }

  const tokens =
    query.match(
      new RegExp("-?[#.]?[\\p{L}\\p{N}_][\\p{L}\\p{N}_+#.-]*", "gu"),
    ) ?? [];

  return [...new Set(
    tokens
      .filter((token) => !token.startsWith("-") && !/^or$/i.test(token))
      .map((token) => token.replace(/\.+$/, "").toLowerCase())
      .filter(Boolean),
  )]
    .sort((a, b) => b.length - a.length)
    .slice(0, 20);
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export interface HighlightPart {
  text: string;
  matched?: boolean;
}

export function splitSearchHighlights(
  text: string,
  query: string,
  fromHeadline = false,
): HighlightPart[] {
  const terms = getHighlightTerms(query);

  if (!terms.length) return [{ text }];

  let value = text;

  // Current keyword search uses [ and ] as ts_headline delimiters.
  // Only remove a delimiter pair if its inner text is a known search term.
  // Exact tag-search excerpts are plain text and must keep their brackets.
  if (fromHeadline && !getExactHashtag(query)) {
    const termSet = new Set(terms.map((term) => term.toLowerCase()));

    value = value.replace(/\[([^\[\]\r\n]{1,100})\]/g, (whole, inner: string) =>
      termSet.has(inner.toLowerCase()) ? inner : whole,
    );
  }

  const pattern = new RegExp(terms.map(escapeRegExp).join("|"), "giu");

  const parts: HighlightPart[] = [];
  let cursor = 0;

  for (const match of value.matchAll(pattern)) {
    const start = match.index ?? 0;

    if (start > cursor) {
      parts.push({ text: value.slice(cursor, start) });
    }

    parts.push({ text: match[0], matched: true });
    cursor = start + match[0].length;
  }

  if (cursor < value.length) {
    parts.push({ text: value.slice(cursor) });
  }

  return parts;
}

export function SearchHighlight({
  text,
  query,
  fromHeadline = false,
}: {
  text: string;
  query: string;
  fromHeadline?: boolean;
}) {
  return (
    <>
      {splitSearchHighlights(text, query, fromHeadline).map((part, index) =>
        part.matched ? (
          <mark
            key={index}
            className="rounded-sm bg-primary/15 text-foreground"
          >
            {part.text}
          </mark>
        ) : (
          <Fragment key={index}>{part.text}</Fragment>
        ),
      )}
    </>
  );
}
