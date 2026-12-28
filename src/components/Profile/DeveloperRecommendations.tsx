"use client";

import Link from "next/link";

import {
  Loader2,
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

import DeveloperCard from "./DeveloperCard";

function getReason(
  item: DeveloperRecommendation,
  mode: DeveloperRecommendationMode,
): string | undefined {
  if (mode === "top-contributors") {
    return `${item.contributionPoints} contribution points in the last 30 days`;
  }

  if (item.sharedInterestCount > 0) {
    return `Shares ${item.sharedInterestCount} of your technology interests`;
  }

  if (item.interactionPoints > 0) {
    return "You've interacted with their content";
  }

  if (item.mutualConnectionCount > 0) {
    return `Followed by ${item.mutualConnectionCount} developers you follow`;
  }

  if (item.streamSuggested) {
    return "Suggested developer";
  }

  if (item.contributionPoints > 0) {
    return "Active community contributor";
  }

  return undefined;
}

export default function DeveloperRecommendations({
  mode,
}: {
  mode: DeveloperRecommendationMode;
}) {
  const query =
    useDeveloperRecommendations(mode);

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
        <div className="flex justify-center p-10">
          <Loader2 className="h-6 w-6 animate-spin" />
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
        <div className="grid gap-4 md:grid-cols-2">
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
