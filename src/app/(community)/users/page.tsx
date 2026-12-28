import type { Metadata } from "next";

import { redirect } from "next/navigation";

import {
  getCommunityViewer,
} from "@/app/server/auth/community-viewer";

import {
  profileListQuerySchema,
} from "@/validation/user.validation";

import type {
  DeveloperDiscoveryMode,
} from "@/types/api";

import DeveloperDiscovery from
  "@/components/Profile/DeveloperDiscovery";

export const metadata: Metadata = {
  title: "Developers | DevNexus",
};

export default async function DevelopersPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string | string[];
    tag?: string | string[];
    mode?: string | string[];
  }>;
}) {
  await getCommunityViewer();

  const params = await searchParams;

  const result = profileListQuerySchema.safeParse({
    q:
      typeof params.q === "string"
        ? params.q.trim() || undefined
        : params.q,

    tag:
      typeof params.tag === "string"
        ? params.tag.trim() || undefined
        : params.tag,
  });

  if (!result.success) {
    redirect("/users");
  }

  const filters = {
    q: result.data.q,
    tag: result.data.tag,
  };

  const mode: DeveloperDiscoveryMode =
    filters.q || filters.tag
      ? "all"
      : params.mode === "top-contributors"
        ? "top-contributors"
        : params.mode === "all"
          ? "all"
          : "for-you";

  return (
    <DeveloperDiscovery
      key={JSON.stringify({
        mode,
        filters,
      })}
      mode={mode}
      filters={filters}
    />
  );
}
