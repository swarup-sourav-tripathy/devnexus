import "server-only";

import type { Page } from "@/types/api";

export const DEFAULT_PAGE_SIZE = 20;

export function paginate<T>(
  rows: T[],
  limit: number,
  getCursor: (item: T) => string,
): Page<T> {
  const hasMore = rows.length > limit;

  const items = rows.slice(0, limit);

  const lastItem = items[items.length - 1];

  return {
    items,

    nextCursor:
      hasMore && lastItem
        ? getCursor(lastItem)
        : null,
  };
}