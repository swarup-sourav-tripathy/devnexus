import "server-only";

import { getStreamClient } from "./client";
import { STREAM_FEED_GROUPS } from "./config";

export interface StreamProfileInput {
  id: string;
  name: string;
  avatarUrl?: string | null;
}

export async function upsertStreamUsers(
  profiles: StreamProfileInput[],
) {
  if (!profiles.length) return;

  const client = getStreamClient();

  await client.upsertUsers(
    profiles.map((profile) => ({
      id: profile.id,
      name: profile.name,
      ...(profile.avatarUrl
        ? { image: profile.avatarUrl }
        : {}),
    })),
  );
}

export async function ensureStreamUserFeeds(userId: string) {
  const client = getStreamClient();

  await Promise.all([
    client.feeds
      .feed(STREAM_FEED_GROUPS.USER, userId)
      .getOrCreate({
        user_id: userId,
      }),

    client.feeds
      .feed(STREAM_FEED_GROUPS.TIMELINE, userId)
      .getOrCreate({
        user_id: userId,
      }),
  ]);
}

export async function syncStreamUser(
  profile: StreamProfileInput,
) {
  await upsertStreamUsers([profile]);

  await ensureStreamUserFeeds(profile.id);
}
