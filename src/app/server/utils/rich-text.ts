import "server-only";

import type {
  RichTextDocument,
} from "@/lib/rich-text";

import {
  normalizeRichText,
} from "@/validation/rich-text.validation";

import {
  contentSchema,
} from "@/validation/common.validation";

import { ApiError } from "./api-error";

interface ContentWrite {
  text: string;

  document: RichTextDocument | null;
}

// Creation overload: content must be available.
export function resolveContentWrite(
  text: string,
  document: RichTextDocument | undefined,
  maxLength: number,
): ContentWrite;

// Update overload: content may remain unchanged.
export function resolveContentWrite(
  text: string | undefined,
  document: RichTextDocument | undefined,
  maxLength: number,
): ContentWrite | undefined;

export function resolveContentWrite(
  text: string | undefined,
  document: RichTextDocument | undefined,
  maxLength: number,
): ContentWrite | undefined {
  // Rich-text documents are authoritative.
  if (document !== undefined) {
    try {
      return normalizeRichText(
        document,
        maxLength,
      );
    } catch {
      throw new ApiError(
        400,
        "Invalid rich-text content",
        "INVALID_RICH_TEXT",
      );
    }
  }

  // Content was not included in this update.
  if (text === undefined) {
    return undefined;
  }

  const parsed = contentSchema(
    maxLength,
  ).safeParse(text);

  if (
    !parsed.success ||
    text.includes("\u0000") ||
    /[\uD800-\uDFFF]/u.test(text)
  ) {
    throw new ApiError(
      400,
      "Invalid plain-text content",
      "INVALID_CONTENT",
    );
  }

  // A plain-text replacement must clear
  // any previously stored rich-text document.
  return {
    text: parsed.data,
    document: null,
  };
}
