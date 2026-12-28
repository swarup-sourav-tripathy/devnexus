import "server-only";

import { z } from "zod";

import { getStreamClient } from "./client";

import { STREAM_FEED_GROUPS } from "./config";

import { idSchema } from "@/validation/common.validation";

const STREAM_RECOMMENDATION_TIMEOUT_MS = 2_000;

const responseSchema = z.object({
  suggestions: z.array(
    z.object({
      feed: z.string(),

      recommendation_score:
        z.number().finite().min(0).max(1),
    }),
  ),
});

interface RecommendationClient {
  getFollowSuggestions?: (
    input: {
      feed_group_id: string;
      user_id: string;
      limit: number;
    },
  ) => Promise<unknown>;
}

export interface StreamDeveloperSuggestion {
  id: string;
  score: number;
}

let unsupportedWarningLogged = false;

export async function getStreamDeveloperSuggestions(
  userId: string,
): Promise<StreamDeveloperSuggestion[]> {
  let timeout:
    | ReturnType<typeof setTimeout>
    | undefined;

  try {
    const feeds = getStreamClient()
      .feeds as unknown as RecommendationClient;

    if (
      typeof feeds.getFollowSuggestions !==
      "function"
    ) {
      if (!unsupportedWarningLogged) {
        console.warn(
          "[STREAM] Follow suggestions are unavailable in the installed SDK",
        );

        unsupportedWarningLogged = true;
      }

      return [];
    }

    const response = await Promise.race([
      feeds.getFollowSuggestions({
        feed_group_id: STREAM_FEED_GROUPS.USER,
        user_id: userId,
        limit: 50,
      }),

      new Promise<null>((resolve) => {
        timeout = setTimeout(
          () => resolve(null),
          STREAM_RECOMMENDATION_TIMEOUT_MS,
        );
      }),
    ]);

    if (response === null) {
      console.warn(
        "[STREAM] Developer recommendations timed out",
      );

      return [];
    }

    const result = responseSchema.safeParse(
      response,
    );

    if (!result.success) {
      console.warn(
        "[STREAM] Invalid recommendation response",
      );

      return [];
    }

    const suggestions = new Map<string, number>();

    const prefix =
      `${STREAM_FEED_GROUPS.USER}:`;

    for (const suggestion of result.data.suggestions) {
      const rawId = suggestion.feed.startsWith(prefix)
        ? suggestion.feed.slice(prefix.length)
        : suggestion.feed;

      const parsed = idSchema.safeParse(rawId);

      if (!parsed.success) {
        continue;
      }

      const id = parsed.data.toLowerCase();

      if (id === userId.toLowerCase()) {
        continue;
      }

      suggestions.set(
        id,
        Math.max(
          suggestions.get(id) ?? 0,
          suggestion.recommendation_score,
        ),
      );
    }

    return Array.from(
      suggestions,
      ([id, score]) => ({
        id,
        score,
      }),
    );
  } catch {
    console.warn(
      "[STREAM] Developer recommendations unavailable",
    );

    return [];
  } finally {
    if (timeout !== undefined) {
      clearTimeout(timeout);
    }
  }
}
