"use client";

import Link from "next/link";

import {
  ArrowLeft,
  Loader2,
} from "lucide-react";

import { useProfile } from "@/hooks/queries/useProfile";

import { Button } from "@/components/ui/button";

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
    <section className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6">
      <Button
        variant="ghost"
        className="-ml-2 gap-2"
        asChild
      >
        <Link href={href}>
          <ArrowLeft className="h-4 w-4" />
          Back to profile
        </Link>
      </Button>

      <Link
        href={href}
        className="flex items-center gap-4"
      >
        <ProfileAvatar
          profile={profile}
          className="h-16 w-16"
        />

        <div className="min-w-0">
          <h1 className="truncate text-xl font-semibold">
            {profile.displayName}
          </h1>

          <p className="truncate text-sm text-muted-foreground">
            @{profile.username}
          </p>
        </div>
      </Link>

      <nav
        aria-label="Profile connections"
        className="grid grid-cols-2 gap-2 rounded-lg bg-muted p-1"
      >
        <Button
          variant={
            kind === "followers"
              ? "secondary"
              : "ghost"
          }
          aria-current={
            kind === "followers"
              ? "page"
              : undefined
          }
          asChild
        >
          <Link href={`${href}/followers`}>
            Followers ({profile.followerCount})
          </Link>
        </Button>

        <Button
          variant={
            kind === "following"
              ? "secondary"
              : "ghost"
          }
          aria-current={
            kind === "following"
              ? "page"
              : undefined
          }
          asChild
        >
          <Link href={`${href}/following`}>
            Following ({profile.followingCount})
          </Link>
        </Button>
      </nav>

      <DeveloperList
        source={{
          kind,
          profileId,
        }}
      />
    </section>
  );
}
