import type { QueryClient } from "@tanstack/react-query";
import type { InfiniteData } from "@tanstack/react-query";

import type {
  FeedAuthor,
  FeedItem,
  Question,
  Post,
  ContentTarget,
  Page,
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

function replaceFeedContent(
  item: FeedItem,
  content: Question | Post,
): FeedItem {
  if (item.targetId !== content.id) {
    return item;
  }

  if (
    item.targetType === "question" &&
    content.contentType === "doubt"
  ) {
    return {
      ...item,
      data: content,
    };
  }

  if (
    item.targetType === "post" &&
    content.contentType !== "doubt"
  ) {
    return {
      ...item,
      contentType: content.contentType,
      data: content,
    };
  }

  return item;
}

export async function updatePublishedContent(
  client: QueryClient,
  userId: string,
  content: Question | Post,
) {
  const feedKey = [
    "account",
    userId,
    "feed",
  ];

  const detailKey = [
    "account",
    userId,
    content.contentType === "doubt"
      ? "questions"
      : "posts",
    "detail",
    content.id,
  ];

  await Promise.all([
    client.cancelQueries({
      queryKey: feedKey,
    }),

    client.cancelQueries({
      queryKey: detailKey,
      exact: true,
    }),
  ]);

  client.setQueryData(
    detailKey,
    content,
  );

  // Update an existing pending publication without
  // restarting its Stream synchronization window.
  client.setQueryData<PendingPublication[]>(
    publishedFeedKey(userId),
    (previous) =>
      previous?.map((entry) => ({
        ...entry,
        item: replaceFeedContent(
          entry.item,
          content,
        ),
      })),
  );

  // Update all cached feed categories and scopes.
  client.setQueriesData<
    InfiniteData<Page<FeedItem>>
  >(
    {
      queryKey: feedKey,
    },
    (previous) =>
      previous
        ? {
            ...previous,
            pages: previous.pages.map((page) => ({
              ...page,
              items: page.items.map((item) =>
                replaceFeedContent(item, content),
              ),
            })),
          }
        : previous,
  );
}

export async function removeDeletedContent(
  client: QueryClient,
  userId: string,
  target: ContentTarget,
) {
  const feedKey = [
    "account",
    userId,
    "feed",
  ];

  await client.cancelQueries({
    queryKey: feedKey,
  });

  removePublishedItems(
    client,
    userId,
    [
      `${target.targetType}_${target.targetId}`,
    ],
  );

  client.setQueriesData<
    InfiniteData<Page<FeedItem>>
  >(
    {
      queryKey: feedKey,
    },
    (previous) =>
      previous
        ? {
            ...previous,
            pages: previous.pages.map((page) => ({
              ...page,
              items: page.items.filter(
                (item) =>
                  !(item.targetType === target.targetType && item.targetId === target.targetId),
              ),
            })),
          }
        : previous,
  );
}

export async function updateCachedBookmarkStatus(
  client: QueryClient,
  userId: string,
  target: ContentTarget,
  bookmarked: boolean,
) {
  const feedKey = [
    "account",
    userId,
    "feed",
  ];

  const detailKey = [
    "account",
    userId,
    target.targetType === "question"
      ? "questions"
      : "posts",
    "detail",
    target.targetId,
  ];

  function updateItem(
    item: FeedItem,
  ): FeedItem {
    if (
      item.targetType !== target.targetType ||
      item.targetId !== target.targetId
    ) {
      return item;
    }

    if (item.targetType === "question") {
      return {
        ...item,
        data: {
          ...item.data,
          bookmarked,
        },
      };
    }

    return {
      ...item,
      data: {
        ...item.data,
        bookmarked,
      },
    };
  }

  await Promise.all([
    client.cancelQueries({
      queryKey: feedKey,
    }),

    client.cancelQueries({
      queryKey: detailKey,
      exact: true,
    }),
  ]);

  client.setQueryData<PendingPublication[]>(
    publishedFeedKey(userId),

    (previous) =>
      previous?.map((entry) => ({
        ...entry,

        item: updateItem(entry.item),
      })),
  );

  client.setQueriesData<
    InfiniteData<Page<FeedItem>>
  >(
    {
      queryKey: feedKey,
    },

    (previous) =>
      previous
        ? {
            ...previous,

            pages: previous.pages.map(
              (page) => ({
                ...page,

                items: page.items.map(
                  updateItem,
                ),
              }),
            ),
          }
        : previous,
  );

  client.setQueryData<Question | Post>(
    detailKey,

    (previous) =>
      previous
        ? {
            ...previous,
            bookmarked,
          }
        : previous,
  );
}
