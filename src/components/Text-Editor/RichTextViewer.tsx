import {
  Fragment,
  type ReactNode,
} from "react";

import {
  isSafeLink,
  plainTextToDocument,
  type RichTextDocument,
} from "@/lib/rich-text";

import { cn } from "@/lib/utils";

import {
  splitHashtags,
  canExtractHashtags,
} from "@/lib/hashtags";

import RichTextCodeBlock from "./RichTextCodeBlock";
import HashtagText from "./HashtagText";

import "./prosemirror.css";

interface RichTextViewerProps {
  document?: RichTextDocument | null;
  text: string;
  className?: string;
  linkHashtags?: boolean;
}

function renderText(
  node: RichTextDocument,
  linkHashtags: boolean,
): ReactNode {
  const initialContent =
    linkHashtags && canExtractHashtags(node)
      ? (
          <HashtagText
            parts={splitHashtags(node.text ?? "")}
          />
        )
      : node.text ?? "";

  return (node.marks ?? []).reduce<ReactNode>(
    (content, mark) => {
      switch (mark.type) {
        case "bold":
          return <strong>{content}</strong>;

        case "italic":
          return <em>{content}</em>;

        case "strike":
          return <s>{content}</s>;

        case "code":
          return <code>{content}</code>;

        case "link": {
          const href = mark.attrs?.href;

          if (
            typeof href !== "string" ||
            !isSafeLink(href)
          ) {
            return content;
          }

          return (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer nofollow"
            >
              {content}
            </a>
          );
        }

        default:
          return content;
      }
    },
    initialContent,
  );
}

function renderNode(
  node: RichTextDocument,
  linkHashtags: boolean,
): ReactNode {
  if (node.type === "text") {
    return renderText(node, linkHashtags);
  }

  const children = (node.content ?? []).map(
    (child, index) => (
      <Fragment key={index}>
        {renderNode(
          child,
          linkHashtags && node.type !== "codeBlock",
        )}
      </Fragment>
    ),
  );

  switch (node.type) {
    case "doc":
      return children;

    case "paragraph":
      return (
        <p>
          {children.length ? children : <br />}
        </p>
      );

    case "heading": {
      switch (node.attrs?.level) {
        case 1:
          return <h1>{children}</h1>;

        case 3:
          return <h3>{children}</h3>;

        default:
          return <h2>{children}</h2>;
      }
    }

    case "bulletList":
      return <ul>{children}</ul>;

    case "orderedList": {
      const start = node.attrs?.start;

      return (
        <ol
          start={
            Number.isInteger(start) &&
            start >= 1 &&
            start <= 100_000
              ? start
              : 1
          }
        >
          {children}
        </ol>
      );
    }

    case "listItem":
      return <li>{children}</li>;

    case "taskList":
      return (
        <ul data-type="taskList">
          {children}
        </ul>
      );

    case "taskItem": {
      const checked =
        node.attrs?.checked === true;

      return (
        <li
          data-type="taskItem"
          data-checked={checked}
        >
          <label>
            <input
              type="checkbox"
              checked={checked}
              readOnly
              disabled
              aria-label={
                checked
                  ? "Completed task"
                  : "Incomplete task"
              }
            />
          </label>

          <div>{children}</div>
        </li>
      );
    }

    case "blockquote":
      return (
        <blockquote>{children}</blockquote>
      );

    case "codeBlock": {
      const code = (node.content ?? [])
        .map((child) =>
          child.type === "hardBreak"
            ? "\n"
            : child.text ?? "",
        )
        .join("");

      const language =
        typeof node.attrs?.language === "string"
          ? node.attrs.language
          : undefined;

      return (
        <RichTextCodeBlock
          code={code}
          language={language}
        />
      );
    }

    case "horizontalRule":
      return <hr />;

    case "hardBreak":
      return <br />;

    default:
      return null;
  }
}

export default function RichTextViewer({
  document,
  text,
  className,
  linkHashtags = false,
}: RichTextViewerProps) {
  const content =
    document?.type === "doc" &&
    document.content?.length
      ? document
      : plainTextToDocument(text);

  return (
    <div
      className={cn(
        "devnexus-rich-text",
        "min-w-0 whitespace-pre-wrap",
        className,
      )}
    >
      {renderNode(
        content,
        linkHashtags && Boolean(document),
      )}
    </div>
  );
}
