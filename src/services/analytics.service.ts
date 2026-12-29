import { api } from "@/lib/api-client";

import type { MyContentAnalytics } from "@/types/api";

export const getMyAnalytics = (
  signal?: AbortSignal,
) =>
  api<MyContentAnalytics>(
    "/api/profile/analytics",
    { signal },
  );
