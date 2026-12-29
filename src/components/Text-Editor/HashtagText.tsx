import { Fragment } from "react";
import Link from "next/link";

import {
  hashtagHref,
  type HashtagPart,
} from "@/lib/hashtags";

export default function HashtagText({
  parts,
}: {
  parts: HashtagPart[];
}) {
  return (
    <>
      {parts.map((part, index) =>
        part.tag ? (
          <Link
            key={index}
            href={hashtagHref(part.tag)}
            className="
              font-medium text-primary
              underline-offset-4
              hover:underline
              transition-colors
            "
          >
            {part.text}
          </Link>
        ) : (
          <Fragment key={index}>
            {part.text}
          </Fragment>
        ),
      )}
    </>
  );
}
