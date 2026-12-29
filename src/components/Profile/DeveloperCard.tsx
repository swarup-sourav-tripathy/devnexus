"use client";

import Link from "next/link";

import { useAuth } from "@/providers/auth-provider";

import {
  Card,
  CardContent,
} from "@/components/ui/card";

import type { Profile } from "@/types/api";

import ProfileAvatar from "./ProfileAvatar";
import FollowButton from "./FollowButton";

export default function DeveloperCard({
  profile,
  recommendationReason,
  compact = false,
}: {
  profile: Profile;
  recommendationReason?: string;
  compact?: boolean;
}) {
  const { user } = useAuth();

  const isOwnProfile =
    user?.id === profile.id;

  if (compact) {
    return (
      <div className="space-y-1.5 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <Link
            href={`/users/${profile.id}`}
            className="flex min-w-0 flex-1 items-center gap-2.5"
          >
            <ProfileAvatar
              profile={profile}
              className="h-9 w-9 shrink-0"
            />

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold hover:text-primary">
                {profile.displayName}
              </p>

              <p className="truncate text-xs text-muted-foreground">
                @{profile.username}
              </p>
            </div>
          </Link>

          {!isOwnProfile && (
            <div className="shrink-0 [&_button]:h-8 [&_button]:px-2 [&_button]:text-xs">
              <FollowButton
                profileId={profile.id}
                following={profile.viewerFollowing}
              />
            </div>
          )}
        </div>

        {recommendationReason && (
          <p
            className="
              line-clamp-2 pl-[46px]
              text-[11px] leading-relaxed
              text-muted-foreground
            "
          >
            {recommendationReason}
          </p>
        )}
      </div>
    );
  }

  const visibleTags = profile.tags.slice(0, 5);

  const remainingTags =
    profile.tags.length - visibleTags.length;

  return (
    <Card
      className="h-full min-w-0 overflow-hidden rounded-xl
        transition-[border-color,box-shadow]
        hover:border-primary/30 hover:shadow-sm"
    >
      <div
        aria-hidden="true"
        className="h-1 bg-gradient-to-r
          from-primary/50 via-primary/15 to-transparent"
      />

      <CardContent className="flex h-[calc(100%-4px)] flex-col gap-4 p-4 sm:p-5">
        <div className="flex min-w-0 items-start justify-between gap-3">
          <Link
            href={`/users/${profile.id}`}
            className="group flex min-w-0 items-center gap-3"
          >
            <ProfileAvatar
              profile={profile}
              className="h-12 w-12 shrink-0 sm:h-14 sm:w-14"
            />

            <div className="min-w-0">
              <p className="truncate font-semibold group-hover:text-primary">
                {profile.displayName}
              </p>

              <p className="truncate text-xs text-muted-foreground">
                @{profile.username}
              </p>
            </div>
          </Link>

          {isOwnProfile && (
            <span className="shrink-0 rounded-md bg-muted px-2 py-1 text-xs text-muted-foreground">
              You
            </span>
          )}
        </div>

        {profile.bio && (
          <p className="line-clamp-3 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground [overflow-wrap:anywhere]">
            {profile.bio}
          </p>
        )}

        {visibleTags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {visibleTags.map((tag) => (
              <Link
                key={tag}
                href={`/users?mode=all&tag=${encodeURIComponent(tag)}`}
                className="max-w-full break-all rounded-md
                  border bg-muted/40 px-2 py-1 text-xs
                  transition-colors hover:border-primary/30
                  hover:bg-primary/10 hover:text-primary"
              >
                #{tag}
              </Link>
            ))}

            {remainingTags > 0 && (
              <Link
                href={`/users/${profile.id}`}
                className="px-1 py-1 text-xs text-muted-foreground hover:text-primary"
              >
                +{remainingTags} more
              </Link>
            )}
          </div>
        )}

        {recommendationReason && (
          <div className="rounded-lg border border-primary/10 bg-primary/5 px-3 py-2">
            <p className="text-xs font-medium leading-relaxed text-primary">
              {recommendationReason}
            </p>
          </div>
        )}

        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t pt-4">
          <Link
            href={`/users/${profile.id}/followers`}
            className="text-xs text-muted-foreground hover:text-primary"
          >
            <strong className="text-sm text-foreground tabular-nums">
              {profile.followerCount.toLocaleString()}
            </strong>

            {" "}
            {profile.followerCount === 1
              ? "follower"
              : "followers"}
          </Link>

          {!isOwnProfile && (
            <FollowButton
              profileId={profile.id}
              following={profile.viewerFollowing}
            />
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export function DeveloperCardSkeleton() {
  return (
    <Card aria-hidden="true">
      <CardContent className="space-y-4 p-5 motion-safe:animate-pulse">
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 rounded-full bg-muted" />

          <div className="space-y-2">
            <div className="h-4 w-28 rounded bg-muted" />
            <div className="h-3 w-20 rounded bg-muted" />
          </div>
        </div>

        <div className="h-4 w-full rounded bg-muted" />
        <div className="h-4 w-2/3 rounded bg-muted" />

        <div className="flex gap-2">
          <div className="h-6 w-16 rounded bg-muted" />
          <div className="h-6 w-20 rounded bg-muted" />
        </div>

        <div className="flex items-center justify-between border-t pt-4">
          <div className="h-4 w-20 rounded bg-muted" />
          <div className="h-8 w-20 rounded-md bg-muted" />
        </div>
      </CardContent>
    </Card>
  );
}
