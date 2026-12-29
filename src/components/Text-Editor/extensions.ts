import Placeholder from "@tiptap/extension-placeholder";
import CodeBlockLowlight from "@tiptap/extension-code-block-lowlight";

import { common, createLowlight } from "lowlight";

import { createDocumentExtensions } from "@/lib/rich-text";
import { CODE_LANGUAGES } from "@/lib/code-languages";

const highlighter = createLowlight(common);

const AUTO_LANGUAGES = [
  "javascript",
  "typescript",
  "python",
  "java",
  "cpp",
  "sql",
  "css",
  "json",
  "xml",
  "bash",
].filter((language) =>
  highlighter.registered(language),
);

type HighlightTree = ReturnType<
  typeof highlighter.highlight
>;

function plainTextTree(code: string): HighlightTree {
  return {
    type: "root",
    children: [
      {
        type: "text",
        value: code,
      },
    ],
  };
}

// Bound highlighting work for large snippets.
const editorHighlighter = {
  ...highlighter,

  listLanguages: () =>
    [
      ...new Set([
        ...highlighter.listLanguages(),
        "plaintext",
      ]),
    ],

  registered: (language: string) =>
    language === "plaintext" ||
    highlighter.registered(language),

  highlight(language: string, code: string) {
    if (
      language === "plaintext" ||
      code.length > 10_000
    ) {
      return plainTextTree(code);
    }

    try {
      return highlighter.highlight(language, code);
    } catch {
      return plainTextTree(code);
    }
  },

  highlightAuto(code: string) {
    if (!code.trim() || code.length > 4_000) {
      return plainTextTree(code);
    }

    try {
      const tree = highlighter.highlightAuto(code, {
        subset: AUTO_LANGUAGES,
      });

      return (tree.data?.relevance ?? 0) >= 2
        ? tree
        : plainTextTree(code);
    } catch {
      return plainTextTree(code);
    }
  },
};

export const editorCodeLanguages =
  CODE_LANGUAGES.filter(
    ({ value }) =>
      !value || editorHighlighter.registered(value),
  );

export function createEditorExtensions(
  placeholder: string,
) {
  return [
    ...createDocumentExtensions({
      codeBlock: false,
    }),

    CodeBlockLowlight.configure({
      lowlight: editorHighlighter,

      HTMLAttributes: {
        class: "devnexus-editor-code",
        spellcheck: "false",
      },
    }),

    Placeholder.configure({
      placeholder,
      showOnlyCurrent: true,
    }),
  ];
}

export const defaultExtensions =
  createEditorExtensions(
    "Start writing, or type / for commands...",
  );
