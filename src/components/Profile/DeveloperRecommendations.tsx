"use client";

import Link from "next/link";

import {
  RefreshCw,
  Users,
} from "lucide-react";

import {
  useDeveloperRecommendations,
} from "@/hooks/queries/useProfile";

import { Button } from "@/components/ui/button";

import {
  Card,
  CardContent,
} from "@/components/ui/card";

import type {
  DeveloperRecommendation,
  DeveloperRecommendationMode,
} from "@/types/api";

import DeveloperCard, {
  DeveloperCardSkeleton,
} from "./DeveloperCard";

function getReason(
  item: DeveloperRecommendation,
  mode: DeveloperRecommendationMode,
): string | undefined {
  if (mode === "top-contributors") {
    return `${item.contributionPoints.toLocaleString()} contribution points in the last 30 days`;
  }

  if (item.sharedInterestCount > 0) {
    return item.sharedInterestCount === 1
      ? "1 shared technology interest"
      : `${item.sharedInterestCount} shared technology interests`;
  }

  if (item.interactionPoints > 0) {
    return "You've interacted with their content";
  }

  if (item.mutualConnectionCount > 0) {
    return item.mutualConnectionCount === 1
      ? "Followed by someone in your network"
      : `Followed by ${item.mutualConnectionCount} developers in your network`;
  }

  if (item.streamSuggested) {
    return "Recommended for your network";
  }

  if (item.contributionPoints > 0) {
    return "Active community contributor";
  }

  return undefined;
}

export default function DeveloperRecommendations({
  mode,
  compact = false,
}: {
  mode: DeveloperRecommendationMode;
  compact?: boolean;
}) {
  const query =
    useDeveloperRecommendations(mode);

  if (compact) {
    return (
      <section
        className="
          overflow-hidden rounded-xl
          border bg-card
        "
      >
        <div className="px-4 pb-2 pt-4">
          <h2 className="text-sm font-semibold">
            {mode === "for-you"
              ? "Suggested developers"
              : "Top contributors"}
          </h2>
        </div>

        {query.isPending ? (
          <div className="space-y-4 px-4 py-4">
            {[1, 2, 3].map((index) => (
              <div
                key={index}
                className="
                  flex items-center gap-3
                  motion-safe:animate-pulse
                "
              >
                <div className="h-9 w-9 shrink-0 rounded-full bg-muted" />

                <div className="flex-1 space-y-2">
                  <div className="h-3 w-3/4 rounded bg-muted" />
                  <div className="h-3 w-1/2 rounded bg-muted" />
                </div>
              </div>
            ))}
          </div>
        ) : query.isError && !query.data ? (
          <div className="space-y-2 px-4 py-4">
            <p className="text-xs text-muted-foreground">
              Unable to load recommendations.
            </p>

            <Button
              variant="outline"
              size="sm"
              disabled={query.isFetching}
              onClick={() => void query.refetch()}
            >
              Try again
            </Button>
          </div>
        ) : query.data?.length ? (
          <div className="divide-y">
            {query.data.slice(0, 3).map((item) => (
              <DeveloperCard
                key={item.profile.id}
                profile={item.profile}
                recommendationReason={getReason(
                  item,
                  mode,
                )}
                compact
              />
            ))}
          </div>
        ) : (
          <p className="px-4 py-5 text-sm text-muted-foreground">
            No new recommendations.
          </p>
        )}

        <Link
          href="/users"
          className="
            block border-t px-4 py-3
            text-xs font-medium text-primary
            transition-colors hover:bg-primary/5
          "
        >
          Explore developers →
        </Link>
      </section>
    );
  }

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-semibold">
          {mode === "for-you"
            ? "Recommended developers"
            : "Top contributors"}
        </h2>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          disabled={query.isFetching}
          aria-label="Refresh recommendations"
          onClick={() => void query.refetch()}
        >
          <RefreshCw
            className={`h-4 w-4 ${
              query.isFetching
                ? "animate-spin"
                : ""
            }`}
          />
        </Button>
      </div>

      {query.isPending ? (
        <div
          aria-busy="true"
          aria-label="Loading recommendations"
          className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3"
        >
          {Array.from({ length: 6 }, (_, index) => (
            <DeveloperCardSkeleton key={index} />
          ))}
        </div>
      ) : query.isError && !query.data ? (
        <Card>
          <CardContent className="space-y-4 p-8 text-center">
            <p>Unable to load recommendations.</p>

            <Button
              variant="outline"
              onClick={() => void query.refetch()}
            >
              Try again
            </Button>
          </CardContent>
        </Card>
      ) : !query.data?.length ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-4 p-10 text-center">
            <Users className="h-10 w-10 text-muted-foreground" />

            <h2 className="font-semibold">
              {mode === "for-you"
                ? "No new recommendations"
                : "No recent contributions"}
            </h2>

            <Button variant="outline" asChild>
              <Link href="/users?mode=all">
                Browse all developers
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
          {query.data.map((item) => (
            <DeveloperCard
              key={item.profile.id}
              profile={item.profile}
              recommendationReason={getReason(
                item,
                mode,
              )}
            />
          ))}
        </div>
      )}
    </section>
  );
}
