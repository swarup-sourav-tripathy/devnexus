import "server-only";

import { sql } from "drizzle-orm";

import { db } from "@/db";

import {
  questions,
  posts,
  answers,
  comments,
  questionVotes,
  answerVotes,
  commentVotes,
  postLikes,
  reposts,
} from "@/db/schema";

import { ApiError } from "@/app/server/utils/api-error";

import type { MyContentAnalytics } from "@/types/api";

export async function getMyContentAnalytics(
  userId: string,
): Promise<MyContentAnalytics> {
  const rows = await db.execute<{
    analytics: MyContentAnalytics;
  }>(sql`
    WITH viewer AS (
      SELECT ${userId}::uuid AS id
    ),

    bounds AS (
      SELECT
        (statement_timestamp() AT TIME ZONE 'UTC')::date AS today
    ),

    my_questions AS (
      SELECT
        q.id,
        q.views,
        q.created_at
      FROM ${questions} AS q
      WHERE q.author_id = (SELECT id FROM viewer)
    ),

    my_posts AS (
      SELECT
        p.id,
        p.category,
        p.views,
        p.created_at
      FROM ${posts} AS p
      WHERE p.author_id = (SELECT id FROM viewer)
    ),

    my_answers AS (
      SELECT
        a.id,
        a.accepted_at,
        a.created_at
      FROM ${answers} AS a
      WHERE a.author_id = (SELECT id FROM viewer)
    ),

    my_comments AS (
      SELECT
        c.id,
        c.created_at
      FROM ${comments} AS c
      WHERE c.author_id = (SELECT id FROM viewer)
    ),

    question_summary AS (
      SELECT
        COUNT(*) AS doubts,
        COALESCE(SUM(q.views), 0) AS views
      FROM my_questions AS q
    ),

    post_summary AS (
      SELECT
        COUNT(*) FILTER (
          WHERE p.category = 'discussion'
        ) AS discussions,

        COUNT(*) FILTER (
          WHERE p.category = 'suggestion'
        ) AS suggestions,

        COALESCE(SUM(p.views), 0) AS views
      FROM my_posts AS p
    ),

    answer_summary AS (
      SELECT
        COUNT(*) AS answers,

        COUNT(*) FILTER (
          WHERE a.accepted_at IS NOT NULL
        ) AS accepted_answers
      FROM my_answers AS a
    ),

    comment_summary AS (
      SELECT COUNT(*) AS comments
      FROM my_comments
    ),

    engagement_summary AS (
      SELECT
        (
          SELECT COUNT(*)
          FROM ${postLikes} AS pl
          INNER JOIN my_posts AS p
            ON p.id = pl.post_id
          WHERE pl.user_id <> (SELECT id FROM viewer)
        ) AS likes_received,

        (
          SELECT COUNT(*)
          FROM ${questionVotes} AS qv
          INNER JOIN my_questions AS q
            ON q.id = qv.question_id
          WHERE qv.vote = 1
            AND qv.user_id <> (SELECT id FROM viewer)
        )
        +
        (
          SELECT COUNT(*)
          FROM ${answerVotes} AS av
          INNER JOIN my_answers AS a
            ON a.id = av.answer_id
          WHERE av.vote = 1
            AND av.user_id <> (SELECT id FROM viewer)
        )
        +
        (
          SELECT COUNT(*)
          FROM ${commentVotes} AS cv
          INNER JOIN my_comments AS c
            ON c.id = cv.comment_id
          WHERE cv.user_id <> (SELECT id FROM viewer)
        ) AS upvotes_received,

        (
          SELECT COUNT(*)
          FROM ${comments} AS c
          INNER JOIN my_questions AS q
            ON q.id = c.question_id
          WHERE c.author_id <> (SELECT id FROM viewer)
        )
        +
        (
          SELECT COUNT(*)
          FROM ${comments} AS c
          INNER JOIN my_posts AS p
            ON p.id = c.post_id
          WHERE c.author_id <> (SELECT id FROM viewer)
        )
        +
        (
          SELECT COUNT(*)
          FROM ${comments} AS c
          INNER JOIN my_answers AS a
            ON a.id = c.answer_id
          WHERE c.author_id <> (SELECT id FROM viewer)
        ) AS comments_received,

        (
          SELECT COUNT(*)
          FROM ${reposts} AS r
          INNER JOIN my_questions AS q
            ON q.id = r.question_id
          WHERE r.user_id <> (SELECT id FROM viewer)
        )
        +
        (
          SELECT COUNT(*)
          FROM ${reposts} AS r
          INNER JOIN my_posts AS p
            ON p.id = r.post_id
          WHERE r.user_id <> (SELECT id FROM viewer)
        ) AS reposts_received
    ),

    days AS (
      SELECT
        b.today - g.day_offset AS day
      FROM bounds AS b
      CROSS JOIN generate_series(0, 29) AS g(day_offset)
    ),

    contribution_events AS (
      SELECT
        (q.created_at AT TIME ZONE 'UTC')::date AS day,
        'published'::text AS kind
      FROM my_questions AS q

      UNION ALL

      SELECT
        (p.created_at AT TIME ZONE 'UTC')::date AS day,
        'published'::text AS kind
      FROM my_posts AS p

      UNION ALL

      SELECT
        (a.created_at AT TIME ZONE 'UTC')::date AS day,
        'answer'::text AS kind
      FROM my_answers AS a

      UNION ALL

      SELECT
        (c.created_at AT TIME ZONE 'UTC')::date AS day,
        'comment'::text AS kind
      FROM my_comments AS c
    ),

    daily_activity AS (
      SELECT
        d.day,

        COUNT(*) FILTER (
          WHERE e.kind = 'published'
        ) AS published,

        COUNT(*) FILTER (
          WHERE e.kind = 'answer'
        ) AS answers,

        COUNT(*) FILTER (
          WHERE e.kind = 'comment'
        ) AS comments

      FROM days AS d
      LEFT JOIN contribution_events AS e
        ON e.day = d.day
      GROUP BY d.day
    ),

    activity_summary AS (
      SELECT
        COALESCE(
          jsonb_agg(
            jsonb_build_object(
              'date', to_char(d.day, 'YYYY-MM-DD'),
              'published', d.published,
              'answers', d.answers,
              'comments', d.comments
            )
            ORDER BY d.day
          ),
          '[]'::jsonb
        ) AS activity
      FROM daily_activity AS d
    )

    SELECT
      jsonb_build_object(
        'summary',
        jsonb_build_object(
          'doubts', qs.doubts,
          'discussions', ps.discussions,
          'suggestions', ps.suggestions,

          'answers', ans.answers,
          'acceptedAnswers', ans.accepted_answers,
          'comments', cs.comments,

          'views', qs.views + ps.views,

          'likesReceived', es.likes_received,
          'upvotesReceived', es.upvotes_received,
          'commentsReceived', es.comments_received,
          'repostsReceived', es.reposts_received
        ),

        'activity',
        acts.activity
      ) AS analytics

    FROM question_summary AS qs
    CROSS JOIN post_summary AS ps
    CROSS JOIN answer_summary AS ans
    CROSS JOIN comment_summary AS cs
    CROSS JOIN engagement_summary AS es
    CROSS JOIN activity_summary AS acts
  `);

  const analytics = rows[0]?.analytics;

  if (!analytics) {
    throw new ApiError(
      500,
      "Unable to load content analytics",
      "ANALYTICS_LOAD_FAILED",
    );
  }

  return analytics;
}
