import type { RichTextDocument } from "@/lib/rich-text";

import { tagSchema } from "@/validation/common.validation";

export interface HashtagPart {
  text: string;
  tag?: string;
}

export function buildHashtagPreview(
  document: RichTextDocument | null | undefined,
  fallback: string,
  maxLength = 600,
): HashtagPart[] {
  const parts: HashtagPart[] = [];

  let remaining = maxLength;
  let truncated = false;

  function append(part: HashtagPart) {
    if (!part.text || truncated) return;

    if (part.text.length <= remaining) {
      parts.push(part);
      remaining -= part.text.length;
      return;
    }

    if (!part.tag && remaining > 0) {
      parts.push({
        text: part.text.slice(0, remaining),
      });
    }

    truncated = true;
    remaining = 0;
  }

  function visit(
    node: RichTextDocument,
    allowHashtags = true,
  ) {
    if (truncated) return;

    const enabled =
      allowHashtags && node.type !== "codeBlock";

    if (node.type === "text") {
      const value = node.text ?? "";

      const segments =
        enabled && canExtractHashtags(node)
          ? splitHashtags(value)
          : [{ text: value }];

      for (const segment of segments) {
        append(segment);
      }

      return;
    }

    if (node.type === "hardBreak") {
      append({ text: "\n" });
      return;
    }

    for (const child of node.content ?? []) {
      visit(child, enabled);
    }

    if (
      node.type === "paragraph" ||
      node.type === "heading" ||
      node.type === "codeBlock"
    ) {
      append({ text: "\n" });
    }
  }

  if (document?.content?.length) {
    visit(document);
  } else {
    append({ text: fallback });
  }

  if (truncated) {
    parts.push({ text: "\u2026" });
  }

  return parts;
}

export function splitHashtags(
  text: string,
): HashtagPart[] {
  const pattern = new RegExp(
    "(^|[^\\p{L}\\p{N}_/#.+@\\\\-])#(\\.?[a-z0-9][a-z0-9+#._-]*)",
    "giu",
  );

  const parts: HashtagPart[] = [];

  let cursor = 0;

  for (const match of text.matchAll(pattern)) {
    const prefix = match[1];

    // Remove trailing sentence punctuation.
    const candidate = match[2].replace(/\.+$/, "");

    const result = tagSchema.safeParse(candidate);

    if (!result.success) continue;

    const start = match.index! + prefix.length;

    const end = start + candidate.length + 1;

    const nextCharacter = String.fromCodePoint(
      text.codePointAt(match.index! + match[0].length) ?? 0,
    );

    if (new RegExp("[\\p{L}\\p{N}]", "u").test(nextCharacter)) {
      continue;
    }

    if (start > cursor) {
      parts.push({
        text: text.slice(cursor, start),
      });
    }

    parts.push({
      text: text.slice(start, end),
      tag: result.data,
    });

    cursor = end;
  }

  if (cursor < text.length) {
    parts.push({
      text: text.slice(cursor),
    });
  }

  return parts;
}

export function canExtractHashtags(
  node: RichTextDocument,
): boolean {
  return !(node.marks ?? []).some(
    (mark) =>
      mark.type === "code" ||
      mark.type === "link",
  );
}

export function extractHashtags(
  document?: RichTextDocument | null,
): string[] {
  const hashtags = new Set<string>();

  function visit(node: RichTextDocument) {
    // Ignore entire code blocks.
    if (node.type === "codeBlock") return;

    if (
      node.type === "text" &&
      node.text &&
      canExtractHashtags(node)
    ) {
      for (const part of splitHashtags(node.text)) {
        if (part.tag) {
          hashtags.add(part.tag);
        }
      }
    }

    for (const child of node.content ?? []) {
      visit(child);
    }
  }

  if (document) {
    visit(document);
  }

  return [...hashtags];
}

export function mergeContentTags(
  manualTags: string[],
  document?: RichTextDocument | null,
) {
  return [
    ...new Set([
      ...manualTags,
      ...extractHashtags(document),
    ]),
  ];
}

export function hashtagHref(tag: string) {
  return `/search?q=${encodeURIComponent(`#${tag}`)}`;
}
