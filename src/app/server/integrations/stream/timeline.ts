import type { ContentType } from "@/types/content";

import { getStreamClient } from "./client";

import {
  STREAM_FEED_GROUPS,
  STREAM_GLOBAL_FEED_ID,
  streamContentFilter,
} from "./config";

export interface StreamTimelineInput {
  userId: string;
  contentType?: ContentType | "all";
  scope: "personalized" | "discover";
  limit: number;
  cursor?: string;
}

export async function getStreamTimeline(
  input: StreamTimelineInput,
) {
  const client = getStreamClient();

  const group =
    input.scope === "discover"
      ? STREAM_FEED_GROUPS.COMMUNITY
      : STREAM_FEED_GROUPS.TIMELINE;

  const feedId =
    input.scope === "discover"
      ? STREAM_GLOBAL_FEED_ID
      : input.userId;

  const feed = client.feeds.feed(group, feedId);

  const response = await feed.getOrCreate({
    user_id: input.userId,

    limit: input.limit,

    ...(input.cursor
      ? { next: input.cursor }
      : {}),

    ...(input.contentType &&
    input.contentType !== "all"
      ? {
          filter: {
            filter_tags: [
              streamContentFilter(input.contentType),
            ],
          },
        }
      : {}),

    ...(input.scope === "discover"
      ? { skip_feed_creation: true }
      : {}),
  });

  return {
    activities: response.activities,
    nextCursor: response.next ?? null,
  };
}