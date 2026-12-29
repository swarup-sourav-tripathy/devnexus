import "server-only";

import { createHash } from "node:crypto";

import {
  sql,
  type SQL,
} from "drizzle-orm";

import { db } from "@/db";

import {
  questions,
  questionTags,
  posts,
  postTags,
  answers,
  tags,
  bookmarks,
} from "@/db/schema";

import { ApiError } from "@/app/server/utils/api-error";
import { validate } from "@/app/server/utils/validation";

import {
  DEFAULT_PAGE_SIZE,
  paginate,
} from "@/app/server/utils/pagination";

import {
  searchCursorSchema,
  type SearchInput,
  type SearchCursorInput,
} from "@/validation/search.validation";
import { tagSchema } from "@/validation/common.validation";

import type {
  SearchResult,
  Page,
} from "@/types/api";

const questionVector = sql`
  to_tsvector(
    'simple'::regconfig,
    ${questions.title} || ' ' || ${questions.description}
  )
`;

const postVector = sql`
  to_tsvector(
    'simple'::regconfig,
    ${posts.title} || ' ' || ${posts.content}
  )
`;

const answerVector = sql`
  to_tsvector(
    'simple'::regconfig,
    ${answers.content}
  )
`;

function relevanceScore(vector: SQL): SQL<number> {
  return sql<number>`
    ROUND(
      ts_rank_cd(
        ${vector},
        search_query.tsq,
        32
      )::numeric * 1000000
    )::int
  `;
}

function createSearchFingerprint(filters: SearchInput): string {
  return createHash("sha256")
    .update(JSON.stringify({
      q: filters.q,
      mode: filters.mode,
      tag: filters.tag ?? null,
      contentType: filters.contentType ?? "all",
    }))
    .digest("hex");
}

function decodeSearchCursor(value: string): SearchCursorInput {
  let parsed: unknown;
  try {
    parsed = JSON.parse(Buffer.from(value, "base64url").toString("utf-8"));
  } catch {
    throw new ApiError(400, "Invalid search cursor", "INVALID_CURSOR");
  }
  return validate(searchCursorSchema, parsed);
}

function encodeSearchCursor(
  result: SearchResult,
  fingerprint: string,
): string {
  const cursor: SearchCursorInput = {
    fingerprint,
    targetType: result.targetType,
    targetId: result.targetId,
    score: result.score,
    createdAt: result.createdAt,
  };
  return Buffer.from(JSON.stringify(cursor)).toString("base64url");
}

async function keywordSearch(
  viewerId: string,
  filters: SearchInput,
): Promise<Page<SearchResult>> {
  const limit = filters.limit ?? DEFAULT_PAGE_SIZE;
  const contentType = filters.contentType ?? "all";
  const fingerprint = createSearchFingerprint(filters);

  const includeDoubts =
    contentType === "all" || contentType === "doubt";
  const parsedHashtag = filters.q.startsWith("#")
    ? tagSchema.safeParse(filters.q.slice(1))
    : null;

  const hashtag = parsedHashtag?.success
    ? parsedHashtag.data
    : undefined;

  const tagOnly = hashtag !== undefined;
  const activeTag = hashtag ?? filters.tag;

  const postCategoryCondition = contentType === "all"
    ? sql`TRUE`
    : contentType === "doubt"
      ? sql`FALSE`
      : sql`${posts.category} = ${contentType}`;

  const questionTagCondition = activeTag
    ? sql`
        EXISTS (
          SELECT 1
          FROM ${questionTags}
          INNER JOIN ${tags}
            ON ${questionTags.tagId} = ${tags.id}
          WHERE ${questionTags.questionId} = ${questions.id}
          AND ${tags.name} = ${activeTag}
        )
      `
    : sql`TRUE`;

  const postTagCondition = activeTag
    ? sql`
        EXISTS (
          SELECT 1
          FROM ${postTags}
          INNER JOIN ${tags}
            ON ${postTags.tagId} = ${tags.id}
          WHERE ${postTags.postId} = ${posts.id}
          AND ${tags.name} = ${activeTag}
        )
      `
    : sql`TRUE`;

  let cursorCondition = sql`TRUE`;
  if (filters.cursor) {
    const cursor = decodeSearchCursor(filters.cursor);
    if (cursor.fingerprint !== fingerprint) {
      throw new ApiError(400, "Cursor does not match the current search", "INVALID_CURSOR");
    }
    cursorCondition = sql`
      (
        b.score,
        b.content_created_at,
        b.target_type,
        b.target_id
      ) < (
        ${cursor.score}::int,
        ${cursor.createdAt}::timestamptz,
        ${cursor.targetType}::text,
        ${cursor.targetId}::uuid
      )
    `;
  }

  const rows = await db.execute<SearchResult & Record<string, unknown>>(sql`
    WITH search_query AS (
      SELECT parsed.tsq
      FROM (
        SELECT websearch_to_tsquery(
          'simple'::regconfig,
          ${filters.q}
        ) AS tsq
      ) AS parsed
      WHERE ${tagOnly}::boolean
        OR querytree(parsed.tsq) NOT IN ('', 'T')
    ),
    candidates AS (
      SELECT
        'question'::text AS target_type,
        ${questions.id} AS target_id,
        'doubt'::text AS content_type,
        ${questions.authorId} AS author_id,
        ${questions.title} AS title,
        ${questions.description} AS body,
        ${questions.createdAt} AS content_created_at,
        NULL::uuid AS matched_answer_id,
        ${tagOnly
          ? sql`0::int`
          : relevanceScore(questionVector)} AS score
      FROM ${questions}
      CROSS JOIN search_query
      WHERE ${includeDoubts}::boolean
        AND (
          ${tagOnly}::boolean
          OR ${questionVector} @@ search_query.tsq
        )
        AND ${questionTagCondition}
      UNION ALL
      SELECT
        'post'::text AS target_type,
        ${posts.id} AS target_id,
        ${posts.category}::text AS content_type,
        ${posts.authorId} AS author_id,
        ${posts.title} AS title,
        ${posts.content} AS body,
        ${posts.createdAt} AS content_created_at,
        NULL::uuid AS matched_answer_id,
        ${tagOnly
          ? sql`0::int`
          : relevanceScore(postVector)} AS score
      FROM ${posts}
      CROSS JOIN search_query
      WHERE ${postCategoryCondition}
        AND (
          ${tagOnly}::boolean
          OR ${postVector} @@ search_query.tsq
        )
        AND ${postTagCondition}
      UNION ALL
      SELECT
        'question'::text AS target_type,
        ${questions.id} AS target_id,
        'doubt'::text AS content_type,
        ${questions.authorId} AS author_id,
        ${questions.title} AS title,
        ${answers.content} AS body,
        ${questions.createdAt} AS content_created_at,
        ${answers.id} AS matched_answer_id,
        ${relevanceScore(answerVector)} AS score
      FROM ${answers}
      INNER JOIN ${questions}
        ON ${answers.questionId} = ${questions.id}
      CROSS JOIN search_query
      WHERE ${includeDoubts && !tagOnly}::boolean
        AND ${answerVector} @@ search_query.tsq
        AND ${questionTagCondition}
    ),
    best_matches AS (
      SELECT DISTINCT ON (target_type, target_id) *
      FROM candidates
      ORDER BY
        target_type,
        target_id,
        score DESC,
        matched_answer_id ASC NULLS FIRST
    ),
    page_matches AS (
      SELECT *
      FROM best_matches AS b
      WHERE ${cursorCondition}
      ORDER BY
        b.score DESC,
        b.content_created_at DESC,
        b.target_type DESC,
        b.target_id DESC
      LIMIT ${limit + 1}
    )
    SELECT
      p.target_type AS "targetType",
      p.target_id AS "targetId",
      p.content_type AS "contentType",
      p.author_id AS "authorId",
      p.title,
      p.matched_answer_id AS "matchedAnswerId",
      p.score,
      to_char(
        p.content_created_at AT TIME ZONE 'UTC',
        'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'
      ) AS "createdAt",
      CASE
        WHEN ${tagOnly}::boolean THEN LEFT(p.body, 500)
        ELSE LEFT(
          ts_headline(
            'simple'::regconfig,
            p.body,
            search_query.tsq,
            'StartSel=[, StopSel=], MaxWords=30, MinWords=10, MaxFragments=2'
          ),
          500
        )
      END AS excerpt,
      CASE
        WHEN p.target_type = 'question' THEN ARRAY(
          SELECT ${tags.name}
          FROM ${questionTags}
          INNER JOIN ${tags}
            ON ${questionTags.tagId} = ${tags.id}
          WHERE ${questionTags.questionId} = p.target_id
          ORDER BY ${tags.name}
        )
        ELSE ARRAY(
          SELECT ${tags.name}
          FROM ${postTags}
          INNER JOIN ${tags}
            ON ${postTags.tagId} = ${tags.id}
          WHERE ${postTags.postId} = p.target_id
          ORDER BY ${tags.name}
        )
      END AS tags,
      EXISTS (
        SELECT 1
        FROM ${bookmarks}
        WHERE ${bookmarks.userId} = ${viewerId}
        AND (
          (p.target_type = 'question' AND ${bookmarks.questionId} = p.target_id)
          OR
          (p.target_type = 'post' AND ${bookmarks.postId} = p.target_id)
        )
      ) AS bookmarked
    FROM page_matches AS p
    CROSS JOIN search_query
    ORDER BY
      p.score DESC,
      p.content_created_at DESC,
      p.target_type DESC,
      p.target_id DESC
  `);

  return paginate<SearchResult>(
    rows,
    limit,
    (result) => encodeSearchCursor(result, fingerprint),
  );
}

export async function searchCommunity(
  viewerId: string,
  filters: SearchInput,
): Promise<Page<SearchResult>> {
  switch (filters.mode) {
    case "keyword":
      return keywordSearch(viewerId, filters);
    case "semantic":
    case "hybrid":
      throw new ApiError(
        501,
        "Semantic and hybrid search are currently unavailable",
        "SEARCH_MODE_NOT_IMPLEMENTED",
      );
    default:
      throw new ApiError(400, "Invalid search mode", "INVALID_SEARCH_MODE");
  }
}
