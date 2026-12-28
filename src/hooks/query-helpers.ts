"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { QueryClient } from "@tanstack/react-query";
import { useAuth } from "@/providers/auth-provider";
import { ApiError } from "@/lib/api-client";

// Scope even public lists by account, because viewer reactions can differ.
export function useAccountScope() {
  const { user, isReady } = useAuth();
  return { user, isReady, scope: ["account", user?.id ?? "guest"] as const };
}

type QueryOptions = {
  enabled?: boolean;
  authRequired?: boolean;
  staleTime?: number;
  refetchOnWindowFocus?: boolean;
  refetchOnMount?: boolean;
  refetchOnReconnect?: boolean;
  retry?: boolean;
  refetchInterval?: number | false;
  refetchIntervalInBackground?: boolean;
};
export function useApiQuery<T>(
  key: readonly unknown[],
  queryFn: (signal: AbortSignal) => Promise<T>,
  options: QueryOptions = {},
) {
  const { user, isReady, scope } = useAccountScope();
  const { authRequired = true, enabled = true, ...rest } = options;
  return useQuery({
    ...rest,
    queryKey: [...scope, ...key],
    queryFn: ({ signal }) => queryFn(signal),
    enabled: isReady && enabled && (!authRequired || Boolean(user)),
  });
}

export function useApiMutation<T, V = void>(
  mutationFn: (variables: V) => Promise<T>,
  invalidateGroups: readonly string[] = [],
  authRequired = true,
  afterSuccess?: (
    data: T,
    variables: V,
    client: QueryClient,
    userId: string | undefined,
  ) => void | Promise<void>,
) {
  const { user, isReady, scope } = useAccountScope();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (variables: V) => {
      if (!isReady || (authRequired && !user))
        throw new ApiError(401, "Please sign in");
      return mutationFn(variables);
    },
    onSuccess: async (data, variables) => {
      await afterSuccess?.(
        data,
        variables,
        client,
        user?.id,
      );

      await Promise.all(
        invalidateGroups.map((group) =>
          client.invalidateQueries({ queryKey: [...scope, group] }),
        ),
      );
    },
  });
}
