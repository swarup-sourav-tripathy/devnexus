"use client";

import Link from "next/link";

import {
  ArrowLeft,
  Pencil,
  Globe,
  Link2,
  ExternalLink,
  UserRound,
  Hash,
} from "lucide-react";

import { useProfile } from "@/hooks/queries/useProfile";
import { useAuth } from "@/providers/auth-provider";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
} from "@/components/ui/card";

import { httpUrlSchema } from "@/validation/common.validation";
import { ApiError } from "@/lib/api-client";

import ProfileChatAction from "@/components/Chat/ProfileChatAction";

import ProfileAvatar from "./ProfileAvatar";
import FollowButton from "./FollowButton";
import ProfileContent from "./ProfileContent";

function ProfileSkeleton() {
  return (
    <div
      aria-label="Loading profile"
      aria-busy="true"
      className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6"
    >
      <Card className="overflow-hidden">
        <div className="motion-safe:animate-pulse">
          <div className="h-24 bg-muted sm:h-32" />

          <div className="space-y-4 p-6">
            <div className="-mt-16 h-24 w-24 rounded-full border-4 border-card bg-muted" />

            <div className="h-7 w-48 rounded-md bg-muted" />

            <div className="h-4 w-32 rounded bg-muted" />

            <div className="h-4 w-56 rounded bg-muted" />
          </div>
        </div>
      </Card>

      <div className="grid gap-5 xl:grid-cols-[260px_minmax(0,1fr)]">
        <Card className="h-56 motion-safe:animate-pulse bg-muted/40" />

        <Card className="h-72 motion-safe:animate-pulse bg-muted/40" />
      </div>
    </div>
  );
}

export default function ProfileDetail({
  id,
}: {
  id: string;
}) {
  const { user } = useAuth();

  const query = useProfile(id);

  if (query.isPending) {
    return <ProfileSkeleton />;
  }

  if (!query.data) {
    const notFound =
      query.error instanceof ApiError &&
      query.error.status === 404;

    return (
      <div className="mx-auto max-w-lg space-y-4 p-10 text-center">
        <UserRound className="mx-auto h-10 w-10 text-muted-foreground" />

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
          <Link href="/users">
            Browse developers
          </Link>
        </Button>
      </div>
    );
  }

  const profile = query.data;

  const isOwnProfile = user?.id === profile.id;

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
  ].flatMap((link) => {
    const parsed = httpUrlSchema.safeParse(link.url);

    return parsed.success
      ? [{ ...link, url: parsed.data }]
      : [];
  });

  const connections = [
    {
      label:
        profile.followerCount === 1
          ? "Follower"
          : "Followers",
      count: profile.followerCount,
      href: `/users/${profile.id}/followers`,
    },
    {
      label: "Following",
      count: profile.followingCount,
      href: `/users/${profile.id}/following`,
    },
  ];

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5 px-4 py-6 sm:px-6">
      <Button
        variant="ghost"
        className="-ml-2 gap-2 text-muted-foreground"
        asChild
      >
        <Link href="/users">
          <ArrowLeft className="h-4 w-4" />
          Developers
        </Link>
      </Button>

      <Card className="overflow-hidden rounded-xl">
        {/* Decorative profile cover */}
        <div
          aria-hidden="true"
          className="relative h-24 overflow-hidden border-b
            bg-gradient-to-br from-primary/20
            via-primary/5 to-muted sm:h-32"
        >
          <div
            className="absolute inset-0 opacity-40"
            style={{
              backgroundImage: `
                linear-gradient(hsl(var(--primary) / 0.13) 1px, transparent 1px),
                linear-gradient(90deg, hsl(var(--primary) / 0.13) 1px, transparent 1px)
              `,
              backgroundSize: "28px 28px",
              maskImage:
                "linear-gradient(to left, black, transparent)",
            }}
          />
        </div>

        <CardContent className="space-y-5 px-5 pb-5 pt-0 sm:px-7 sm:pb-7">
          <div className="relative flex flex-wrap items-end justify-between gap-4">
            <ProfileAvatar
              profile={profile}
              className="-mt-12 h-24 w-24 shrink-0
                border-4 border-card text-2xl
                sm:-mt-14 sm:h-28 sm:w-28"
            />

            <div className="pt-3">
              {isOwnProfile ? (
                <Button asChild className="gap-2">
                  <Link href="/profile/edit">
                    <Pencil className="h-4 w-4" />
                    Edit profile
                  </Link>
                </Button>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <ProfileChatAction recipientId={profile.id} />

                  <FollowButton
                    profileId={profile.id}
                    following={profile.viewerFollowing}
                  />
                </div>
              )}
            </div>
          </div>

          <div className="min-w-0">
            <h1 className="break-words text-2xl font-bold tracking-tight sm:text-3xl">
              {profile.displayName}
            </h1>

            <p className="mt-1 break-all text-sm text-muted-foreground">
              @{profile.username}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            {connections.map((connection) => (
              <Link
                key={connection.href}
                href={connection.href}
                className="group flex items-baseline gap-1.5 text-sm"
              >
                <strong className="text-base font-semibold tabular-nums group-hover:text-primary">
                  {connection.count.toLocaleString()}
                </strong>

                <span className="text-muted-foreground group-hover:text-primary">
                  {connection.label}
                </span>
              </Link>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="grid items-start gap-5 xl:grid-cols-[260px_minmax(0,1fr)] 2xl:grid-cols-[280px_minmax(0,1fr)]">
        <aside className="min-w-0 space-y-4">
          <Card>
            <CardContent className="space-y-5 p-5">
              <section className="space-y-3">
                <h2 className="flex items-center gap-2 text-sm font-semibold">
                  <UserRound className="h-4 w-4 text-primary" />
                  About
                </h2>

                {profile.bio ? (
                  <p className="whitespace-pre-wrap text-sm leading-relaxed [overflow-wrap:anywhere]">
                    {profile.bio}
                  </p>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    {isOwnProfile
                      ? "Introduce yourself to the community."
                      : "No bio added yet."}
                  </p>
                )}

                {isOwnProfile && !profile.bio && (
                  <Link
                    href="/profile/edit"
                    className="inline-block text-xs font-medium text-primary hover:underline"
                  >
                    Add a bio
                  </Link>
                )}
              </section>

              <section className="space-y-3 border-t pt-5">
                <h2 className="flex items-center gap-2 text-sm font-semibold">
                  <Hash className="h-4 w-4 text-primary" />

                  Technology interests
                </h2>

                {profile.tags.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {profile.tags.map((tag) => (
                      <Link
                        key={tag}
                        href={`/users?mode=all&tag=${encodeURIComponent(tag)}`}
                        className="max-w-full break-all rounded-md
                          border bg-muted/40 px-2 py-1
                          text-xs font-medium
                          transition-colors hover:border-primary/30
                          hover:bg-primary/10 hover:text-primary"
                      >
                        #{tag}
                      </Link>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No interests added yet.
                  </p>
                )}

                {isOwnProfile && (
                  <Link
                    href="/profile/edit#technology-interests"
                    className="inline-block text-xs font-medium text-primary hover:underline"
                  >
                    Manage interests
                  </Link>
                )}
              </section>

              {links.length > 0 && (
                <section className="space-y-3 border-t pt-5">
                  <h2 className="text-sm font-semibold">
                    Links
                  </h2>

                  <div className="space-y-2">
                    {links.map((link) => {
                      const Icon = link.icon;

                      return (
                        <a
                          key={link.label}
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-2
                            rounded-md px-2 py-2 text-sm
                            transition-colors hover:bg-muted
                            hover:text-primary"
                        >
                          <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />

                          <span className="flex-1 truncate">
                            {link.label}
                          </span>

                          <ExternalLink className="h-3 w-3 shrink-0 text-muted-foreground" />
                        </a>
                      );
                    })}
                  </div>
                </section>
              )}
            </CardContent>
          </Card>
        </aside>

        <div className="min-w-0">
          <ProfileContent
            key={profile.id}
            profile={profile}
          />
        </div>
      </div>
    </div>
  );
}
