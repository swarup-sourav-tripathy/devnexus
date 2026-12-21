import {
  api,
  apiPath,
} from "@/lib/api-client";

import type {
  Tag,
  TagFilters,
  Page,
} from "@/types/api";

export const getTags = (
  filters: TagFilters = {},
  signal?: AbortSignal,
) =>
  api<Page<Tag>>(
    apiPath("/api/tags", filters),
    { signal },
  );