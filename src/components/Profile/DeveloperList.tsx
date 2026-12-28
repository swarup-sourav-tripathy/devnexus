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

import DeveloperCard from "./DeveloperCard";

interface DeveloperListProps {
  source: ProfileListSource;
}

export default function DeveloperList({
  source,
}: DeveloperListProps) {
  const query = useInfiniteProfiles(source);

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

  const emptyMessage =
    source.kind === "followers"
      ? "No followers yet"
      : source.kind === "following"
        ? "Not following anyone yet"
        : "No developers found";

  if (query.isPending) {
    return (
      <div className="grid gap-4 md:grid-cols-2">
        {[1, 2, 3, 4].map((index) => (
          <Card key={index}>
            <CardContent className="animate-pulse space-y-4 p-5">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-full bg-muted" />

                <div className="flex-1 space-y-2">
                  <div className="h-3 w-32 rounded bg-muted" />

                  <div className="h-3 w-24 rounded bg-muted" />
                </div>
              </div>

              <div className="h-10 rounded bg-muted" />

              <div className="h-8 rounded bg-muted" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (query.isError && !query.data) {
    return (
      <Card>
        <CardContent className="space-y-4 p-8 text-center">
          <h2 className="font-semibold">
            Unable to load developers
          </h2>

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

  return (
    <div className="space-y-5">
      {profiles.length ? (
        <div className="grid gap-4 md:grid-cols-2">
          {profiles.map((profile) => (
            <DeveloperCard
              key={profile.id}
              profile={profile}
            />
          ))}
        </div>
      ) : (
        <Card>
          <CardContent
            className="
              flex flex-col items-center
              gap-3 p-10 text-center
            "
          >
            <Users className="h-10 w-10 text-muted-foreground" />

            <h2 className="font-semibold">
              {emptyMessage}
            </h2>

            {source.kind === "directory" && (
              <p className="text-sm text-muted-foreground">
                Try a different name or technology.
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {query.hasNextPage && (
        <div className="flex justify-center">
          <Button
            variant="outline"
            disabled={query.isFetching}
            onClick={() =>
              void query.fetchNextPage()
            }
          >
            {query.isFetchingNextPage ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />

                Loading...
              </>
            ) : query.isFetchNextPageError ? (
              "Retry loading more"
            ) : (
              "Load more"
            )}
          </Button>
        </div>
      )}
    </div>
  );
}
