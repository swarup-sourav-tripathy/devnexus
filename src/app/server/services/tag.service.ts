import "server-only";

import {
  and,
  asc,
  gt,
  sql,
} from "drizzle-orm";

import { db } from "@/db";

import { tags } from "@/db/schema";

import {
  DEFAULT_PAGE_SIZE,
  paginate,
} from "@/app/server/utils/pagination";

import type {
  TagListQueryInput,
} from "@/validation/user.validation";

import type {
  Tag,
  Page,
} from "@/types/api";

export async function listTags(
  filters: TagListQueryInput,
): Promise<Page<Tag>> {
  const limit = filters.limit ?? DEFAULT_PAGE_SIZE;

  const { q, cursor } = filters;

  const rows = await db
    .select({
      id: tags.id,

      name: tags.name,
    })
    .from(tags)
    .where(
      and(
        q
          ? sql`
              strpos(
                lower(${tags.name}),
                lower(${q})
              ) > 0
            `
          : undefined,

        cursor
          ? gt(tags.name, cursor)
          : undefined,
      ),
    )
    .orderBy(asc(tags.name))
    .limit(limit + 1);

  return paginate(
    rows,
    limit,
    (tag) => tag.name,
  );
}