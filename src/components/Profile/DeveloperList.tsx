"use client";

import {
  Loader2,
  Users,
} from "lucide-react";

import {
  useInfiniteProfiles,
  type ProfileListSource,
} from "@/hooks/queries/useProfile";

import { Button } from "@/components/ui/button";

import {
  Card,
  CardContent,
} from "@/components/ui/card";

import DeveloperCard, {
  DeveloperCardSkeleton,
} from "./DeveloperCard";

export default function DeveloperList({
  source,
}: {
  source: ProfileListSource;
}) {
  const query = useInfiniteProfiles(source, 20);

  const profiles = [
    ...new Map(
      (query.data?.pages ?? [])
        .flatMap((page) => page.items)
        .map((profile) => [
          profile.id,
          profile,
        ]),
    ).values(),
  ];

  if (query.isPending) {
    return (
      <div
        aria-busy="true"
        aria-label="Loading developers"
        className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3"
      >
        {Array.from({ length: 6 }, (_, index) => (
          <DeveloperCardSkeleton key={index} />
        ))}
      </div>
    );
  }

  if (query.isError && !query.data) {
    return (
      <Card>
        <CardContent className="space-y-3 p-8 text-center">
          <p className="text-sm text-muted-foreground">
            Unable to load developers.
          </p>

          <Button
            variant="outline"
            onClick={() => void query.refetch()}
          >
            Try again
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!profiles.length) {
    const message =
      source.kind === "followers"
        ? "No followers yet"
        : source.kind === "following"
          ? "Not following anyone yet"
          : "No developers found";

    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 p-10 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-primary/10">
            <Users className="h-7 w-7 text-primary" />
          </div>

          <h2 className="font-semibold">{message}</h2>

          {source.kind === "directory" && (
            <p className="text-sm text-muted-foreground">
              Try a different name or technology interest.
            </p>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      {query.isError && !query.isFetchNextPageError && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3"
        >
          <p className="text-sm text-muted-foreground">
            Unable to refresh developers.
          </p>

          <Button
            variant="outline"
            size="sm"
            onClick={() => void query.refetch()}
          >
            Retry
          </Button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
        {profiles.map((profile) => (
          <DeveloperCard
            key={profile.id}
            profile={profile}
          />
        ))}
      </div>

      {query.hasNextPage && (
        <div className="flex justify-center">
          <Button
            variant="outline"
            disabled={query.isFetching}
            onClick={() => void query.fetchNextPage()}
            className="gap-2"
          >
            {query.isFetchingNextPage ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading...
              </>
            ) : query.isFetchNextPageError ? (
              "Retry loading more"
            ) : (
              "Load more developers"
            )}
          </Button>
        </div>
      )}
    </div>
  );
}
