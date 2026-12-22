import "server-only";

import {
  createHmac,
  timingSafeEqual,
} from "node:crypto";

import { ApiError } from "./api-error";

import {
  feedCursorSchema,
  type FeedCursorInput,
} from "@/validation/feed.validation";

function sign(payload: string) {
  const secret = process.env.FEED_CURSOR_SECRET;

  if (!secret || !/^[a-f0-9]{64}$/i.test(secret)) {
    throw new ApiError(
      500,
      "Feed cursor configuration is missing",
      "FEED_CONFIG_ERROR",
    );
  }

  return createHmac(
    "sha256",
    Uint8Array.from(Buffer.from(secret, "hex")),
  )
    .update(payload)
    .digest();
}

function invalidCursor() {
  return new ApiError(
    400,
    "Invalid feed cursor",
    "INVALID_CURSOR",
  );
}

export function encodeFeedCursor(
  cursor: FeedCursorInput,
): string {
  const parsed = feedCursorSchema.safeParse(cursor);

  if (!parsed.success) {
    throw new ApiError(
      503,
      "Unable to generate feed cursor",
      "FEED_CURSOR_ERROR",
    );
  }

  const payload = Buffer.from(
    JSON.stringify(parsed.data),
  ).toString("base64url");

  const signature = sign(payload).toString(
    "base64url",
  );

  return `${payload}.${signature}`;
}

export function decodeFeedCursor(
  cursor: string,
): FeedCursorInput {
  const [payload, signature, ...remaining] =
    cursor.split(".");

  if (
    !payload ||
    !signature ||
    remaining.length ||
    !/^[A-Za-z0-9_-]+$/.test(payload) ||
    !/^[A-Za-z0-9_-]+$/.test(signature)
  ) {
    throw invalidCursor();
  }

  const expected = Uint8Array.from(sign(payload));

  const actual = Uint8Array.from(
    Buffer.from(
      signature,
      "base64url",
    ),
  );

  if (
    expected.length !== actual.length ||
    !timingSafeEqual(expected, actual)
  ) {
    throw invalidCursor();
  }

  let decoded: unknown;

  try {
    decoded = JSON.parse(
      Buffer.from(
        payload,
        "base64url",
      ).toString("utf-8"),
    );
  } catch {
    throw invalidCursor();
  }

  const parsed = feedCursorSchema.safeParse(decoded);

  if (!parsed.success) {
    throw invalidCursor();
  }

  return parsed.data;
}