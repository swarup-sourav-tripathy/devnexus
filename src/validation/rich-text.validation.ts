import { z } from "zod";
import { getSchema, type JSONContent } from "@tiptap/core";

import {
  createDocumentExtensions,
  isSafeLink,
  type RichTextDocument,
  type RichTextValue,
} from "@/lib/rich-text";

const MAX_DEPTH = 24;
const MAX_NODES = 5000;
const MAX_DOCUMENT_BYTES = 512 * 1024;

const documentSchema = getSchema(
  createDocumentExtensions(),
);

const nodeTypeSchema = z.enum([
  "doc",
  "paragraph",
  "text",
  "heading",
  "bulletList",
  "orderedList",
  "listItem",
  "taskList",
  "taskItem",
  "blockquote",
  "codeBlock",
  "horizontalRule",
  "hardBreak",
]);

const markTypeSchema = z.enum([
  "bold",
  "italic",
  "strike",
  "code",
  "link",
]);

const rawMarkSchema = z
  .object({
    type: markTypeSchema,
      attrs: z.record(z.string(), z.unknown()).optional(),
  })
  .strict();

const rawNodeSchema = z
  .object({
    type: nodeTypeSchema,

      attrs: z.record(z.string(), z.unknown()).optional(),

    text: z.string().optional(),

    marks: z.array(rawMarkSchema)
      .max(5)
      .optional(),

    content: z.array(z.unknown())
      .max(MAX_NODES)
      .optional(),
  })
  .strict();

const linkAttributesSchema = z
  .object({
    href: z.string()
      .max(2048)
      .refine(isSafeLink),

    target: z.string().max(100).nullable().optional(),

    rel: z.string().max(200).nullable().optional(),

    class: z.string().max(200).nullable().optional(),

    title: z.string().max(200).nullable().optional(),
  })
  .strict();

function normalizeMark(
  mark: z.infer<typeof rawMarkSchema>,
) {
  if (mark.type === "link") {
    const attrs = linkAttributesSchema.parse(
      mark.attrs,
    );

    return {
      type: "link",

      attrs: {
        href: new URL(attrs.href).href,
        target: "_blank",
        rel: "noopener noreferrer nofollow",
      },
    };
  }

  if (Object.keys(mark.attrs ?? {}).length > 0) {
    throw new Error("Unsupported mark attributes");
  }

  return {
    type: mark.type,
  };
}

function normalizeAttributes(
  node: z.infer<typeof rawNodeSchema>,
) {
  const attrs = node.attrs ?? {};

  switch (node.type) {
    case "heading":
      return z
        .object({
          level: z.union([
            z.literal(1),
            z.literal(2),
            z.literal(3),
          ]),
        })
        .strict()
        .parse(attrs);

    case "orderedList":
      return z
        .object({
          start: z.number()
            .int()
            .min(1)
            .max(100_000)
            .default(1),
        })
        .strict()
        .parse(attrs);

    case "taskItem":
      return z
        .object({
          checked: z.boolean().default(false),
        })
        .strict()
        .parse(attrs);

    case "codeBlock":
      return z
        .object({
          language: z.string()
            .regex(/^[a-zA-Z0-9_+.#-]{1,50}$/)
            .nullable()
            .optional(),
        })
        .strict()
        .parse(attrs);

    default:
      if (Object.keys(attrs).length > 0) {
        throw new Error("Unsupported node attributes");
      }

      return undefined;
  }
}

export function normalizeRichText(
  input: unknown,
  maxLength: number,
): RichTextValue {
  let nodeCount = 0;
  let textLength = 0;

  function normalizeNode(
    input: unknown,
    depth: number,
  ): JSONContent {
    nodeCount++;

    if (
      depth > MAX_DEPTH ||
      nodeCount > MAX_NODES
    ) {
      throw new Error("Document is too complex");
    }

    const node = rawNodeSchema.parse(input);

    const result: JSONContent = {
      type: node.type,
    };

    const attrs = normalizeAttributes(node);

    if (attrs) {
      result.attrs = attrs;
    }

    if (node.type === "text") {
      if (
        !node.text ||
        node.content !== undefined
      ) {
        throw new Error("Invalid text node");
      }

      if (
        node.text.includes("\u0000") ||
        /[\uD800-\uDFFF]/u.test(node.text)
      ) {
        throw new Error("Invalid text character");
      }

      textLength += node.text.length;

      if (textLength > maxLength) {
        throw new Error("Content is too long");
      }

      result.text = node.text;
    } else if (node.text !== undefined) {
      throw new Error("Unexpected text attribute");
    }

    if (node.marks?.length) {
      result.marks = node.marks.map(
        normalizeMark,
      );
    }

    if (node.content !== undefined) {
      result.content = node.content.map(
        (child) => normalizeNode(
          child,
          depth + 1,
        ),
      );
    }

    return result;
  }

  const normalized = normalizeNode(input, 0);

  const document =
    documentSchema.nodeFromJSON(normalized);

  if (
    document.type !==
    documentSchema.topNodeType
  ) {
    throw new Error("Invalid root document");
  }

  // Validate content, marks and nesting.
  document.check();

  const text = document.textBetween(
    0,
    document.content.size,
    "\n",
    (node) =>
      node.type.name === "hardBreak"
        ? "\n"
        : "",
  );

  if (!text.trim()) {
    throw new Error("Content cannot be empty");
  }

  if (text.length > maxLength) {
    throw new Error("Content is too long");
  }

  const canonicalDocument = document.toJSON();

  const documentBytes = new TextEncoder().encode(
    JSON.stringify(canonicalDocument),
  ).length;

  if (documentBytes > MAX_DOCUMENT_BYTES) {
    throw new Error("Document is too large");
  }

  return {
    document: canonicalDocument,
    text,
  };
}

export function richTextValueSchema(
  maxLength: number,
) {
  return z.unknown().transform(
    (input, context): RichTextValue => {
      try {
        return normalizeRichText(
          input,
          maxLength,
        );
      } catch {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          message:
            "Invalid, empty or oversized rich-text content",
        });

        return z.NEVER;
      }
    },
  );
}

export function richTextDocumentSchema(
  maxLength: number,
) {
  const validator = richTextValueSchema(
    maxLength,
  );

  return z.custom<RichTextDocument>(
    (value) =>
      validator.safeParse(value).success,
    {
      message:
        "Invalid, empty or oversized rich-text document",
    },
  );
}
