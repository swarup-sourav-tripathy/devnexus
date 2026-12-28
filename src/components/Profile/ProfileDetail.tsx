"use client";

import Link from "next/link";

import {
  ArrowLeft,
  Pencil,
  Globe,
  Link2,
  ExternalLink,
  Loader2,
} from "lucide-react";

import { useProfile } from "@/hooks/queries/useProfile";

import { useAuth } from "@/providers/auth-provider";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

import { httpUrlSchema } from "@/validation/common.validation";

import { ApiError } from "@/lib/api-client";

import ProfileAvatar from "./ProfileAvatar";
import FollowButton from "./FollowButton";
import ProfileContent from "./ProfileContent";

export default function ProfileDetail({
  id,
}: {
  id: string;
}) {
  const { user } = useAuth();

  const query = useProfile(id);

  if (query.isPending) {
    return (
      <div className="flex min-h-[300px] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!query.data) {
    const notFound =
      query.error instanceof ApiError &&
      query.error.status === 404;

    return (
      <div className="mx-auto max-w-lg space-y-4 p-10 text-center">
        <h1 className="text-xl font-semibold">
          {notFound
            ? "Profile not found"
            : "Unable to load profile"}
        </h1>

        {!notFound && (
          <Button
            variant="outline"
            onClick={() => void query.refetch()}
          >
            Try again
          </Button>
        )}

        <Button asChild variant="ghost">
          <Link href="/home">
            Return to community
          </Link>
        </Button>
      </div>
    );
  }

  const profile = query.data;

  const isOwnProfile =
    user?.id === profile.id;

  const links = [
    {
      label: "Website",
      url: profile.websiteUrl,
      icon: Globe,
    },
    {
      label: "LinkedIn",
      url: profile.linkedinUrl,
      icon: Link2,
    },
    {
      label: "X / Twitter",
      url: profile.twitterUrl,
      icon: ExternalLink,
    },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-7 px-4 py-6 sm:px-6">
      <Button
        variant="ghost"
        className="-ml-2 gap-2"
        asChild
      >
        <Link href="/home">
          <ArrowLeft className="h-4 w-4" />
          Back to community
        </Link>
      </Button>

      <Card className="overflow-hidden">
        <div
          className="
            h-24 border-b
            bg-gradient-to-r
            from-primary/15 via-primary/5
            to-muted
            sm:h-32
          "
        />

        <CardContent className="space-y-5 p-5 sm:p-7">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <ProfileAvatar
              profile={profile}
              className="
                -mt-16 h-24 w-24
                border-4 border-card text-2xl
              "
            />

            {isOwnProfile ? (
              <Button
                variant="outline"
                className="gap-2"
                asChild
              >
                <Link href="/profile/edit">
                  <Pencil className="h-4 w-4" />

                  Edit profile
                </Link>
              </Button>
            ) : (
              <FollowButton
                profileId={profile.id}
                following={profile.viewerFollowing}
              />
            )}
          </div>

          <div>
            <h1 className="break-words text-2xl font-bold tracking-tight">
              {profile.displayName}
            </h1>

            <p className="mt-1 text-sm text-muted-foreground">
              @{profile.username}
            </p>
          </div>

          {profile.bio && (
            <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
              {profile.bio}
            </p>
          )}

          <div className="flex flex-wrap gap-5 text-sm">
            <Link
              href={`/users/${profile.id}/followers`}
              className="text-muted-foreground hover:text-primary"
            >
              <strong className="text-foreground">
                {profile.followerCount.toLocaleString()}
              </strong>
              {" "}Followers
            </Link>

            <Link
              href={`/users/${profile.id}/following`}
              className="text-muted-foreground hover:text-primary"
            >
              <strong className="text-foreground">
                {profile.followingCount.toLocaleString()}
              </strong>
              {" "}Following
            </Link>
          </div>

          {links.some(
            (link) =>
              httpUrlSchema.safeParse(link.url).success,
          ) && (
            <div className="flex flex-wrap gap-4">
              {links.map((link) => {
                const parsed =
                  httpUrlSchema.safeParse(link.url);

                if (!parsed.success) {
                  return null;
                }

                const Icon = link.icon;

                return (
                  <a
                    key={link.label}
                    href={parsed.data}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="
                      inline-flex items-center gap-2
                      text-sm text-primary
                      hover:underline
                    "
                  >
                    <Icon className="h-4 w-4" />

                    {link.label}
                  </a>
                );
              })}
            </div>
          )}

          {profile.tags.length > 0 && (
            <div className="space-y-3 border-t pt-5">
              <h2 className="text-sm font-semibold">
                Technology interests
              </h2>

              <div className="flex flex-wrap gap-2">
                {profile.tags.map((tag) => (
                  <Link
                    key={tag}
                    href={`/users?tag=${encodeURIComponent(tag)}`}
                    className="
                      rounded-md border bg-muted/50
                      px-3 py-1 text-xs font-medium
                      hover:text-primary
                    "
                  >
                    #{tag}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <ProfileContent
        key={profile.id}
        profile={profile}
      />
    </div>
  );
}
