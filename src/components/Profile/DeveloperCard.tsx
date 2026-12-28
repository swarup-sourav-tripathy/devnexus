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
}: {
  profile: Profile;
  recommendationReason?: string;
}) {
  const { user } = useAuth();

  const isOwnProfile =
    user?.id === profile.id;

  const visibleTags = profile.tags.slice(0, 5);

  const remainingTags =
    profile.tags.length - visibleTags.length;

  return (
    <Card className="h-full transition-shadow hover:shadow-md">
      <CardContent className="flex h-full flex-col gap-4 p-5">
        <div className="flex items-center justify-between gap-3">
          <Link
            href={`/users/${profile.id}`}
            className="flex min-w-0 items-center gap-3"
          >
            <ProfileAvatar
              profile={profile}
              className="h-12 w-12"
            />

            <div className="min-w-0">
              <p className="truncate font-semibold hover:text-primary">
                {profile.displayName}
              </p>

              <p className="truncate text-xs text-muted-foreground">
                @{profile.username}
              </p>
            </div>
          </Link>

          {isOwnProfile && (
            <span className="text-xs text-muted-foreground">
              You
            </span>
          )}
        </div>

        {profile.bio && (
          <p
            className="
              line-clamp-3 whitespace-pre-wrap
              break-words text-sm
              text-muted-foreground
            "
          >
            {profile.bio}
          </p>
        )}

        {recommendationReason && (
          <p className="text-xs font-medium text-primary">
            {recommendationReason}
          </p>
        )}

        {visibleTags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {visibleTags.map((tag) => (
              <Link
                key={tag}
                href={`/users?tag=${encodeURIComponent(tag)}`}
                className="
                  rounded-md border bg-muted/50
                  px-2 py-1 text-xs
                  hover:text-primary
                "
              >
                #{tag}
              </Link>
            ))}

            {remainingTags > 0 && (
              <span className="px-1 py-1 text-xs text-muted-foreground">
                +{remainingTags} more
              </span>
            )}
          </div>
        )}

        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t pt-4">
          <div className="text-xs text-muted-foreground">
            <strong className="text-foreground">
              {profile.followerCount.toLocaleString()}
            </strong>

            {" "}followers
          </div>

          <FollowButton
            profileId={profile.id}
            following={profile.viewerFollowing}
          />
        </div>
      </CardContent>
    </Card>
  );
}
