export const POST_CATEGORIES = [
  "discussion",
  "suggestion",
] as const;

export const CONTENT_TYPES = [
  "doubt",
  ...POST_CATEGORIES,
] as const;

export type PostCategory = (typeof POST_CATEGORIES)[number];

export type ContentType = (typeof CONTENT_TYPES)[number];