import Link from "next/link";

import { hashtagHref } from "@/lib/hashtags";

export default function TagComponent({
  tags,
}: {
  tags: string[];
}) {
  if (!tags.length) return null;

  return (
    <ul
      aria-label="Tags"
      className="flex flex-wrap gap-2"
    >
      {[...new Set(tags)].map((tag) => (
        <li key={tag}>
          <Link
            href={hashtagHref(tag)}
            className="
              inline-flex rounded-md border
              bg-muted/40 px-2.5 py-1
              text-xs font-medium
              text-muted-foreground
              transition-colors
              hover:border-primary/40
              hover:bg-primary/10
              hover:text-primary
            "
          >
            #{tag}
          </Link>
        </li>
      ))}
    </ul>
  );
}
