import {
  api,
  apiPath,
} from "@/lib/api-client";

import type {
  FeedItem,
  FeedFilters,
  Page,
} from "@/types/api";

export const getFeed = (
  params: FeedFilters = {},
  signal?: AbortSignal
) =>
  api<Page<FeedItem>>(
    apiPath("/api/feed", params),
    { signal }
  );
