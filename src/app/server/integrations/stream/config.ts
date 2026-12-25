export const STREAM_FEED_GROUPS = {
  USER: "user",
  TIMELINE: "timeline",
  TOPIC: "topic",
  COMMUNITY: "community",
} as const;

export const STREAM_SYSTEM_USER_ID = "devnexus_system";

export const STREAM_GLOBAL_FEED_ID = "global";

export const STREAM_ACTIVITY_COPY_LIMIT = 100;

export const STREAM_MAX_ACTIVITY_FEEDS = 25;

export const streamUserFeed = (userId: string) =>
  `${STREAM_FEED_GROUPS.USER}:${userId}`;

export const streamTimelineFeed = (userId: string) =>
  `${STREAM_FEED_GROUPS.TIMELINE}:${userId}`;

export const streamTopicFeed = (tagId: string) =>
  `${STREAM_FEED_GROUPS.TOPIC}:${tagId}`;

export const streamCommunityFeed = () =>
  `${STREAM_FEED_GROUPS.COMMUNITY}:${STREAM_GLOBAL_FEED_ID}`;

export const streamActivityId = (
  entity: "question" | "post",
  contentId: string,
) => `${entity}_${contentId}`;

export const streamRepostActivityId = (
  repostId: string,
) => `repost_${repostId}`;

export const streamContentFilter = (
  contentType: "doubt" | "discussion" | "suggestion",
) => `type:${contentType}`;
