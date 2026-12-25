import type { ContentType } from "@/types/content";

import { getStreamClient } from "./client";

import {
  STREAM_MAX_ACTIVITY_FEEDS,
  streamActivityId,
  streamRepostActivityId,
  streamUserFeed,
  streamTimelineFeed,
  streamCommunityFeed,
  streamTopicFeed,
  streamContentFilter,
} from "./config";

import { ensureStreamUserFeeds } from "./user";
import { ensureStreamTopicFeed } from "./follow";

export interface StreamActivityInput {
  contentId: string;
  contentType: ContentType;
  authorId: string;
  title: string;
  tagIds: string[];
  createdAt: Date;
}

function getContentEntity(contentType: ContentType) {
  return contentType === "doubt" ? "question" : "post";
}

function hasSameValues(
  first: string[],
  second: string[],
) {
  const a = new Set(first);
  const b = new Set(second);

  return (
    a.size === b.size &&
    [...a].every((value) => b.has(value))
  );
}

function isStreamNotFound(error: unknown) {
  if (!error || typeof error !== "object") {
    return false;
  }

  const streamError = error as {
    statusCode?: number;
    status?: number;
    response?: {
      status?: number;
    };
  };

  return (
    streamError.statusCode === 404 ||
    streamError.status === 404 ||
    streamError.response?.status === 404
  );
}

export async function syncStreamActivity(
  input: StreamActivityInput,
) {
  const client = getStreamClient();

  const entity = getContentEntity(input.contentType);

  const tagIds = [...new Set(input.tagIds)];

  const id = streamActivityId(
    entity,
    input.contentId,
  );

  const feeds = [
    streamUserFeed(input.authorId),
    streamTimelineFeed(input.authorId),
    streamCommunityFeed(),
    ...tagIds.map(streamTopicFeed),
  ];

  if (feeds.length > STREAM_MAX_ACTIVITY_FEEDS) {
    throw new Error(
      "Activity exceeds the maximum Stream feed limit",
    );
  }

  await ensureStreamUserFeeds(input.authorId);

  for (const tagId of tagIds) {
    await ensureStreamTopicFeed(tagId);
  }

  const filterTags = [
    streamContentFilter(input.contentType),
  ];

  const custom = {
    contentId: input.contentId,
    contentType: input.contentType,
    entity,
    tagIds,
    originalCreatedAt: input.createdAt.toISOString(),
  };

  const response = await client.feeds.addActivity({
    id,

    // Stable provider type, even if a post changes category.
    type: entity === "question" ? "doubt" : "post",

    user_id: input.authorId,
    text: input.title,
    feeds,
    filter_tags: filterTags,
    custom,

    visibility: "public",
    skip_push: true,
    skip_enrich_url: true,
    create_notification_activity: false,
  });

  // Ensure removed tags also remove old feed memberships.
  if (
    !hasSameValues(
      response.activity?.feeds ?? [],
      feeds,
    ) ||
    !hasSameValues(
      response.activity?.filter_tags ?? [],
      filterTags,
    )
  ) {
    await client.feeds.updateActivityPartial({
      id,
      user_id: input.authorId,
      set: {
        feeds,
        filter_tags: filterTags,
        custom,
      },
    });
  }

  return id;
}

export async function deleteStreamActivity(
  entity: "question" | "post",
  contentId: string,
  authorId: string,
) {
  const client = getStreamClient();

  try {
    await client.feeds.deleteActivity({
      id: streamActivityId(entity, contentId),
      user_id: authorId,
      hard_delete: true,
    });
  } catch (error) {
    // Already-deleted activities are considered synchronized.
    if (isStreamNotFound(error)) {
      return;
    }

    throw error;
  }
}

type StreamRepostIdentity = {
  repostId: string;
  userId: string;
  targetType: "question" | "post";
  targetId: string;
};

export type StreamRepostActivityInput =
  StreamRepostIdentity &
    (
      | {
          active: false;
        }
      | {
          active: true;
          contentType: ContentType;
          createdAt: Date;
        }
    );

async function getStreamActivityIfExists(id: string) {
  const client = getStreamClient();

  try {
    const response = await client.feeds.getActivity({ id });

    if (!response.activity) {
      throw new Error("Invalid Stream activity response");
    }

    return response.activity;
  } catch (error) {
    if (isStreamNotFound(error)) {
      return null;
    }

    throw error;
  }
}

export async function streamActivityExists(
  entity: "question" | "post",
  contentId: string,
) {
  const activity = await getStreamActivityIfExists(
    streamActivityId(entity, contentId),
  );

  return activity !== null;
}

export async function syncStreamRepostActivity(
  input: StreamRepostActivityInput,
) {
  const client = getStreamClient();
  const id = streamRepostActivityId(input.repostId);

  if (!input.active) {
    try {
      await client.feeds.deleteActivity({
        id,
        user_id: input.userId,
        hard_delete: true,
      });
    } catch (error) {
      if (isStreamNotFound(error)) return;
      throw error;
    }

    return;
  }

  await ensureStreamUserFeeds(input.userId);

  const feeds = [
    streamUserFeed(input.userId),
    streamTimelineFeed(input.userId),
    streamCommunityFeed(),
  ];

  const filterTags = [
    streamContentFilter(input.contentType),
  ];

  const custom = {
    repostId: input.repostId,
    targetType: input.targetType,
    targetId: input.targetId,
    contentType: input.contentType,
    originalCreatedAt: input.createdAt.toISOString(),
  };

  const existing = await getStreamActivityIfExists(id);

  if (existing) {
    await client.feeds.updateActivityPartial({
      id,
      user_id: input.userId,
      set: {
        feeds,
        filter_tags: filterTags,
        custom,
      },
    });

    return;
  }

  const response = await client.feeds.addActivity({
    id,
    type: "repost",
    user_id: input.userId,
    parent_id: streamActivityId(
      input.targetType,
      input.targetId,
    ),
    feeds,
    filter_tags: filterTags,
    custom,
    visibility: "public",
    skip_push: true,
    skip_enrich_url: true,
    create_notification_activity: false,
  });

  if (
    !hasSameValues(
      response.activity?.feeds ?? [],
      feeds,
    ) ||
    !hasSameValues(
      response.activity?.filter_tags ?? [],
      filterTags,
    )
  ) {
    await client.feeds.updateActivityPartial({
      id,
      user_id: input.userId,
      set: {
        feeds,
        filter_tags: filterTags,
        custom,
      },
    });
  }
}
