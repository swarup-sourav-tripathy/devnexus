import type { JSONContent } from "@tiptap/core";

import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import TaskList from "@tiptap/extension-task-list";
import TaskItem from "@tiptap/extension-task-item";

export type RichTextDocument = JSONContent;

export interface RichTextValue {
  document: RichTextDocument;
  text: string;
}

export function createEmptyDocument(): RichTextDocument {
  return {
    type: "doc",
    content: [
      {
        type: "paragraph",
      },
    ],
  };
}

export function plainTextToDocument(
  text: string,
): RichTextDocument {
  if (!text) {
    return createEmptyDocument();
  }

  return {
    type: "doc",

    content: text
      .split(/\r\n|\n|\r/)
      .map((line) => ({
        type: "paragraph",

        ...(line
          ? {
              content: [
                {
                  type: "text",
                  text: line,
                },
              ],
            }
          : {}),
      })),
  };
}

export function isSafeLink(value: string): boolean {
  try {
    const url = new URL(value);

    return (
      value.length <= 2048 &&
      (url.protocol === "http:" ||
        url.protocol === "https:") &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

export function createDocumentExtensions({
  codeBlock = true,
}: {
  codeBlock?: boolean;
} = {}) {
  return [
    StarterKit.configure({
      codeBlock: codeBlock ? {} : false,

      heading: {
        levels: [1, 2, 3],
      },

      dropcursor: {
        width: 2,
        color: "hsl(var(--primary))",
      },

      gapcursor: false,
    }),

    Link.configure({
      openOnClick: false,
      autolink: true,
      linkOnPaste: true,
      defaultProtocol: "https",
      isAllowedUri: (url, context) =>
        context.defaultValidate(url) &&
        isSafeLink(url),
      HTMLAttributes: {
        target: "_blank",
        rel: "noopener noreferrer nofollow",
      },
    }),

    TaskList,

    TaskItem.configure({
      nested: true,
    }),
  ];
}
