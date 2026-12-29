"use client";

import Link from "next/link";

import {
  ArrowLeft,
  Loader2,
} from "lucide-react";

import { useProfile } from "@/hooks/queries/useProfile";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
} from "@/components/ui/card";

import ProfileAvatar from "./ProfileAvatar";
import DeveloperList from "./DeveloperList";

interface ProfileConnectionsProps {
  profileId: string;
  kind: "followers" | "following";
}

export default function ProfileConnections({
  profileId,
  kind,
}: ProfileConnectionsProps) {
  const query = useProfile(profileId);

  const href = `/users/${profileId}`;

  if (query.isPending) {
    return (
      <div className="flex justify-center p-12">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  if (!query.data) {
    return (
      <div className="space-y-4 p-10 text-center">
        <p>Unable to load profile.</p>

        <Button
          variant="outline"
          onClick={() => void query.refetch()}
        >
          Try again
        </Button>

        <Button variant="ghost" asChild>
          <Link href="/users">
            Browse developers
          </Link>
        </Button>
      </div>
    );
  }

  const profile = query.data;

  return (
    <section className="mx-auto w-full max-w-5xl space-y-5 px-4 py-6 sm:px-6">
      <Button
        variant="ghost"
        className="-ml-2 gap-2 text-muted-foreground"
        asChild
      >
        <Link href={href}>
          <ArrowLeft className="h-4 w-4" />
          Back to profile
        </Link>
      </Button>

      <Card>
        <CardContent className="space-y-5 p-5 sm:p-6">
          <Link
            href={href}
            className="group flex min-w-0 items-center gap-4"
          >
            <ProfileAvatar
              profile={profile}
              className="h-16 w-16 shrink-0"
            />

            <div className="min-w-0">
              <h1 className="truncate text-xl font-semibold group-hover:text-primary">
                {profile.displayName}
              </h1>

              <p className="truncate text-sm text-muted-foreground">
                @{profile.username}
              </p>
            </div>
          </Link>

          <nav
            aria-label="Profile connections"
            className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1"
          >
            <Button
              variant={
                kind === "followers"
                  ? "default"
                  : "ghost"
              }
              className="h-auto min-h-10 whitespace-normal px-2 text-xs sm:text-sm"
              aria-current={
                kind === "followers"
                  ? "page"
                  : undefined
              }
              asChild
            >
              <Link href={`${href}/followers`}>
                Followers ({profile.followerCount.toLocaleString()})
              </Link>
            </Button>

            <Button
              variant={
                kind === "following"
                  ? "default"
                  : "ghost"
              }
              className="h-auto min-h-10 whitespace-normal px-2 text-xs sm:text-sm"
              aria-current={
                kind === "following"
                  ? "page"
                  : undefined
              }
              asChild
            >
              <Link href={`${href}/following`}>
                Following ({profile.followingCount.toLocaleString()})
              </Link>
            </Button>
          </nav>
        </CardContent>
      </Card>

      <DeveloperList
        source={{
          kind,
          profileId,
        }}
      />
    </section>
  );
}
