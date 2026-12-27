import type { QueryClient } from "@tanstack/react-query";

import type {
  FeedAuthor,
  FeedItem,
  Question,
  Post,
} from "@/types/api";

export const FEED_SYNC_POLL_MS = 5_000;

const FEED_SYNC_WINDOW_MS = 60_000;

export interface PendingPublication {
  item: FeedItem;
  pollUntil: number;
}

export const publishedFeedKey = (userId: string) =>
  ["account", userId, "published-feed-items"] as const;

export function rememberPublishedItem(
  client: QueryClient,
  author: FeedAuthor,
  content: Question | Post,
) {
  if (content.authorId !== author.id) {
    return;
  }

  const item: FeedItem =
    content.contentType === "doubt"
      ? {
          id: `question_${content.id}`,
          targetType: "question",
          targetId: content.id,
          contentType: "doubt",
          createdAt: content.createdAt,
          author,
          repost: null,
          data: content,
        }
      : {
          id: `post_${content.id}`,
          targetType: "post",
          targetId: content.id,
          contentType: content.category,
          createdAt: content.createdAt,
          author,
          repost: null,
          data: content,
        };

  client.setQueryData<PendingPublication[]>(
    publishedFeedKey(author.id),
    (previous = []) => [
      {
        item,
        pollUntil: Date.now() + FEED_SYNC_WINDOW_MS,
      },
      ...previous.filter(
        (entry) => entry.item.id !== item.id,
      ),
    ],
  );
}

export function removePublishedItems(
  client: QueryClient,
  userId: string,
  ids: readonly string[],
) {
  const removedIds = new Set(ids);

  client.setQueryData<PendingPublication[]>(
    publishedFeedKey(userId),
    (previous) =>
      previous?.filter(
        (entry) => !removedIds.has(entry.item.id),
      ),
  );
}
