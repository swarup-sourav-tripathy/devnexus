import Placeholder from "@tiptap/extension-placeholder";

import {
  createDocumentExtensions,
} from "@/lib/rich-text";

export function createEditorExtensions(
  placeholder: string,
) {
  return [
    ...createDocumentExtensions(),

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
