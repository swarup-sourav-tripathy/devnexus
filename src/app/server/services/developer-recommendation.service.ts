import "server-only";

import { sql } from "drizzle-orm";

import { db } from "@/db";

import {
  profiles,
  profileTags,
  follows,
  questions,
  posts,
  answers,
  comments,
  questionVotes,
  answerVotes,
  commentVotes,
  postLikes,
  bookmarks,
} from "@/db/schema";

import {
  findProfilesByIds,
} from "./profile.sevice";

import {
  getStreamDeveloperSuggestions,
} from "@/app/server/integrations/stream/recommendations";

import type {
  DeveloperRecommendation,
} from "@/types/api";

import type {
  DeveloperRecommendationQueryInput,
} from "@/validation/user.validation";

interface RankingRow {
  id: string;
  score: number;
  contributionPoints: number;
  sharedInterestCount: number;
  interactionPoints: number;
  mutualConnectionCount: number;
  streamSuggested: boolean;
}

export async function listDeveloperRecommendations(
  viewerId: string,
  filters: DeveloperRecommendationQueryInput,
): Promise<DeveloperRecommendation[]> {
  const limit = filters.limit ?? 20;

  const personalized =
    filters.mode === "for-you";

  const streamSuggestions = personalized
    ? await getStreamDeveloperSuggestions(viewerId)
    : [];

  const rows = await db.execute<
    RankingRow & Record<string, unknown>
  >(sql`
    WITH cutoff AS (
      SELECT now() - interval '30 days' AS since
    ),

    weights(
      kind,
      contribution_weight,
      interaction_weight,
      contribution_cap,
      interaction_cap
    ) AS (
      VALUES
        ('question', 3, 0, 10, 0),
        ('post', 3, 0, 10, 0),
        ('answer', 5, 5, 20, 5),
        ('accepted_answer', 15, 0, 10, 0),
        ('comment', 1, 3, 20, 5),
        ('upvote', 3, 2, 50, 10),
        ('like', 2, 2, 50, 10),
        ('bookmark', 0, 1, 0, 5)
    ),

    events(
      kind,
      contributor_id,
      actor_id,
      recipient_id
    ) AS (
      SELECT
        'question',
        q.author_id,
        q.author_id,
        NULL::uuid
      FROM ${questions} AS q
      WHERE q.created_at >=
        (SELECT since FROM cutoff)

      UNION ALL

      SELECT
        'post',
        p.author_id,
        p.author_id,
        NULL::uuid
      FROM ${posts} AS p
      WHERE p.created_at >=
        (SELECT since FROM cutoff)

      UNION ALL

      SELECT
        'answer',
        a.author_id,
        a.author_id,
        q.author_id
      FROM ${answers} AS a
      INNER JOIN ${questions} AS q
        ON q.id = a.question_id
      WHERE a.created_at >=
        (SELECT since FROM cutoff)

      UNION ALL

      SELECT
        'accepted_answer',
        a.author_id,
        NULL::uuid,
        NULL::uuid
      FROM ${answers} AS a
      INNER JOIN ${questions} AS q
        ON q.id = a.question_id
      WHERE a.accepted_at >=
        (SELECT since FROM cutoff)
      AND a.author_id <> q.author_id

      UNION ALL

      SELECT
        'comment',
        c.author_id,
        c.author_id,
        COALESCE(
          parent.author_id,
          q.author_id,
          a.author_id,
          p.author_id
        )
      FROM ${comments} AS c
      LEFT JOIN ${comments} AS parent
        ON parent.id = c.parent_comment_id
      LEFT JOIN ${questions} AS q
        ON q.id = c.question_id
      LEFT JOIN ${answers} AS a
        ON a.id = c.answer_id
      LEFT JOIN ${posts} AS p
        ON p.id = c.post_id
      WHERE c.created_at >=
        (SELECT since FROM cutoff)

      UNION ALL

      SELECT
        'upvote',
        q.author_id,
        v.user_id,
        q.author_id
      FROM ${questionVotes} AS v
      INNER JOIN ${questions} AS q
        ON q.id = v.question_id
      WHERE v.vote = 1
      AND v.user_id <> q.author_id
      AND v.created_at >=
        (SELECT since FROM cutoff)

      UNION ALL

      SELECT
        'upvote',
        a.author_id,
        v.user_id,
        a.author_id
      FROM ${answerVotes} AS v
      INNER JOIN ${answers} AS a
        ON a.id = v.answer_id
      WHERE v.vote = 1
      AND v.user_id <> a.author_id
      AND v.created_at >=
        (SELECT since FROM cutoff)

      UNION ALL

      SELECT
        'upvote',
        c.author_id,
        v.user_id,
        c.author_id
      FROM ${commentVotes} AS v
      INNER JOIN ${comments} AS c
        ON c.id = v.comment_id
      WHERE v.user_id <> c.author_id
      AND v.created_at >=
        (SELECT since FROM cutoff)

      UNION ALL

      SELECT
        'like',
        p.author_id,
        l.user_id,
        p.author_id
      FROM ${postLikes} AS l
      INNER JOIN ${posts} AS p
        ON p.id = l.post_id
      WHERE l.user_id <> p.author_id
      AND l.created_at >=
        (SELECT since FROM cutoff)

      UNION ALL

      SELECT
        'bookmark',
        NULL::uuid,
        b.user_id,
        COALESCE(q.author_id, p.author_id)
      FROM ${bookmarks} AS b
      LEFT JOIN ${questions} AS q
        ON q.id = b.question_id
      LEFT JOIN ${posts} AS p
        ON p.id = b.post_id
      WHERE b.user_id = ${viewerId}::uuid
      AND b.created_at >=
        (SELECT since FROM cutoff)
    ),

    contribution_counts AS (
      SELECT
        contributor_id AS id,
        kind,
        COUNT(*) AS event_count
      FROM events
      WHERE contributor_id IS NOT NULL
      GROUP BY contributor_id, kind
    ),

    contributions AS (
      SELECT
        c.id,
        SUM(
          LEAST(
            c.event_count,
            w.contribution_cap
          ) * w.contribution_weight
        )::int AS points
      FROM contribution_counts AS c
      INNER JOIN weights AS w
        ON w.kind = c.kind
      GROUP BY c.id
    ),

    interaction_counts AS (
      SELECT
        recipient_id AS id,
        kind,
        COUNT(*) AS event_count
      FROM events
      WHERE actor_id = ${viewerId}::uuid
      AND recipient_id IS NOT NULL
      AND recipient_id <> ${viewerId}::uuid
      GROUP BY recipient_id, kind
    ),

    interactions AS (
      SELECT
        i.id,
        SUM(
          LEAST(
            i.event_count,
            w.interaction_cap
          ) * w.interaction_weight
        )::int AS points
      FROM interaction_counts AS i
      INNER JOIN weights AS w
        ON w.kind = i.kind
      GROUP BY i.id
    ),

    shared_interests AS (
      SELECT
        other.user_id AS id,
        COUNT(*)::int AS interest_count
      FROM ${profileTags} AS mine
      INNER JOIN ${profileTags} AS other
        ON other.tag_id = mine.tag_id
      WHERE mine.user_id = ${viewerId}::uuid
      AND other.user_id <> ${viewerId}::uuid
      GROUP BY other.user_id
    ),

    mutual_connections AS (
      SELECT
        second.following_id AS id,
        COUNT(*)::int AS connection_count
      FROM ${follows} AS first
      INNER JOIN ${follows} AS second
        ON second.follower_id =
          first.following_id
      WHERE first.follower_id =
        ${viewerId}::uuid
      GROUP BY second.following_id
    ),

    stream_scores AS (
      SELECT
        s.id,
        MAX(s.score) AS score
      FROM jsonb_to_recordset(
        ${JSON.stringify(streamSuggestions)}::jsonb
      ) AS s(
        id uuid,
        score double precision
      )
      GROUP BY s.id
    ),

    signals AS (
      SELECT
        p.id,
        COALESCE(c.points, 0)
          AS contribution_points,
        COALESCE(i.points, 0)
          AS interaction_points,
        COALESCE(si.interest_count, 0)
          AS shared_interest_count,
        COALESCE(mc.connection_count, 0)
          AS mutual_connection_count,
        COALESCE(ss.score, 0)
          AS stream_score,
        (ss.id IS NOT NULL)
          AS stream_suggested
      FROM ${profiles} AS p
      LEFT JOIN contributions AS c
        ON c.id = p.id
      LEFT JOIN interactions AS i
        ON i.id = p.id
      LEFT JOIN shared_interests AS si
        ON si.id = p.id
      LEFT JOIN mutual_connections AS mc
        ON mc.id = p.id
      LEFT JOIN stream_scores AS ss
        ON ss.id = p.id
      WHERE (
        NOT ${personalized}::boolean
        OR (
          p.id <> ${viewerId}::uuid
          AND NOT EXISTS (
            SELECT 1
            FROM ${follows} AS existing_follow
            WHERE existing_follow.follower_id =
              ${viewerId}::uuid
            AND existing_follow.following_id =
              p.id
          )
        )
      )
    ),

    ranked AS (
      SELECT
        signals.*,
        (
          0.30 * LEAST(
            shared_interest_count / 3.0,
            1.0
          )
          +
          0.30 * (
            interaction_points /
            (interaction_points + 10.0)
          )
          +
          0.20 * GREATEST(
            stream_score,
            LEAST(
              mutual_connection_count / 3.0,
              1.0
            )
          )
          +
          0.20 * (
            contribution_points /
            (contribution_points + 50.0)
          )
        )::double precision AS score
      FROM signals
    )

    SELECT
      id,
      CASE
        WHEN ${personalized}::boolean
        THEN score
        ELSE (
          contribution_points /
          (contribution_points + 50.0)
        )::double precision
      END AS score,
      contribution_points
        AS "contributionPoints",
      shared_interest_count
        AS "sharedInterestCount",
      interaction_points
        AS "interactionPoints",
      mutual_connection_count
        AS "mutualConnectionCount",
      stream_suggested
        AS "streamSuggested"
    FROM ranked
    WHERE
      ${personalized}::boolean
      OR contribution_points > 0
    ORDER BY
      CASE
        WHEN ${personalized}::boolean
        THEN score
        ELSE contribution_points::double precision
      END DESC,
      contribution_points DESC,
      id ASC
    LIMIT ${limit}
  `);

  if (!rows.length) {
    return [];
  }

  const selectedProfiles =
    await findProfilesByIds(
      rows.map((row) => row.id),
      viewerId,
    );

  const profileMap = new Map(
    selectedProfiles.map((profile) => [
      profile.id,
      profile,
    ]),
  );

  return rows.flatMap((row) => {
    const profile = profileMap.get(row.id);

    if (!profile) {
      return [];
    }

    if (
      personalized &&
      profile.viewerFollowing
    ) {
      return [];
    }

    return [
      {
        profile,
        score: row.score,
        contributionPoints:
          row.contributionPoints,
        sharedInterestCount:
          row.sharedInterestCount,
        interactionPoints:
          row.interactionPoints,
        mutualConnectionCount:
          row.mutualConnectionCount,
        streamSuggested:
          row.streamSuggested,
      },
    ];
  });
}
