import {
  api,
  apiPath,
} from "@/lib/api-client";

import type {
  SearchParams,
  SearchResult,
  Page,
} from "@/types/api";

export const search = (
  params: SearchParams,
  signal?: AbortSignal
) =>
  api<Page<SearchResult>>(
    apiPath("/api/search", params),
    { signal }
  );
