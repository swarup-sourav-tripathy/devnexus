import { getStreamClient } from "./client";

import {
  STREAM_FEED_GROUPS,
  STREAM_SYSTEM_USER_ID,
  STREAM_ACTIVITY_COPY_LIMIT,
  streamTimelineFeed,
  streamUserFeed,
  streamTopicFeed,
} from "./config";

import { ensureStreamUserFeeds } from "./user";

export async function ensureStreamTopicFeed(tagId: string) {
  const client = getStreamClient();

  await client.feeds
    .feed(STREAM_FEED_GROUPS.TOPIC, tagId)
    .getOrCreate({
      user_id: STREAM_SYSTEM_USER_ID,
      data: {
        visibility: "public",
      },
    });
}

export async function setStreamUserFollow(
  followerId: string,
  followingId: string,
  following: boolean,
) {
  if (followerId === followingId) {
    throw new Error("A user cannot follow themselves");
  }

  const client = getStreamClient();

  const source = streamTimelineFeed(followerId);
  const target = streamUserFeed(followingId);

  if (following) {
    await Promise.all([
      ensureStreamUserFeeds(followerId),
      ensureStreamUserFeeds(followingId),
    ]);

    await client.feeds.getOrCreateFollow({
      source,
      target,
      push_preference: "none",
      activity_copy_limit: STREAM_ACTIVITY_COPY_LIMIT,
    });
  } else {
    await client.feeds.getOrCreateUnfollow({
      source,
      target,
    });
  }
}

async function getExistingTopicFollows(userId: string) {
  const client = getStreamClient();

  const topics = new Set<string>();

  let next: string | undefined;

  do {
    const response = await client.feeds.queryFollows({
      filter: {
        source_feed: streamTimelineFeed(userId),
      },
      limit: 50,
      ...(next ? { next } : {}),
    });

    for (const follow of response.follows) {
      if (
        follow.target_feed.group_id ===
        STREAM_FEED_GROUPS.TOPIC
      ) {
        topics.add(follow.target_feed.id);
      }
    }

    next = response.next;
  } while (next);

  return topics;
}

export async function syncStreamInterests(
  userId: string,
  tagIds: string[],
) {
  const client = getStreamClient();

  await ensureStreamUserFeeds(userId);

  const desiredTopics = new Set(tagIds);

  const existingTopics =
    await getExistingTopicFollows(userId);

  const source = streamTimelineFeed(userId);

  // Follow newly selected interests.
  for (const tagId of desiredTopics) {
    if (existingTopics.has(tagId)) {
      continue;
    }

    await ensureStreamTopicFeed(tagId);

    await client.feeds.getOrCreateFollow({
      source,
      target: streamTopicFeed(tagId),
      push_preference: "none",
      activity_copy_limit: STREAM_ACTIVITY_COPY_LIMIT,
    });
  }

  // Unfollow removed interests.
  for (const tagId of existingTopics) {
    if (desiredTopics.has(tagId)) {
      continue;
    }

    await client.feeds.getOrCreateUnfollow({
      source,
      target: streamTopicFeed(tagId),
    });
  }
}