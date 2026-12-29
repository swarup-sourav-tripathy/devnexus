"use client";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  EditorRoot,
  EditorContent,
  EditorCommand,
  EditorCommandEmpty,
  EditorCommandItem,
  EditorCommandList,
  handleCommandNavigation,
  type EditorInstance,
} from "novel";
import { BubbleMenu } from "@tiptap/react";

import {
  createEmptyDocument,
  type RichTextDocument,
  type RichTextValue,
} from "@/lib/rich-text";

import { cn } from "@/lib/utils";

import { createEditorExtensions } from "./extensions";

import {
  slashCommand,
  suggestionItems,
} from "./SlashCommand";

import EditorToolbar from "./EditorToolbar";

import "./prosemirror.css";

interface TextEditorProps {
  initialContent?: RichTextDocument;
  onChange: (value: RichTextValue) => void;
  onBlur?: () => void;
  placeholder?: string;
  maxLength?: number;
  disabled?: boolean;
  className?: string;
  id?: string;
  invalid?: boolean;
}

function getEditorValue(
  editor: EditorInstance,
): RichTextValue {
  return {
    document: editor.getJSON(),
    text: editor.getText({
      blockSeparator: "\n",
    }),
  };
}

export default function TextEditor({
  initialContent,
  onChange,
  onBlur,
  placeholder = "Start writing, or type / for commands...",
  maxLength = 20_000,
  disabled = false,
  className,
  id,
  invalid = false,
}: TextEditorProps) {
  const [editor, setEditor] =
    useState<EditorInstance | null>(null);

  const [characterCount, setCharacterCount] =
    useState(0);

  const [, setRevision] = useState(0);

  const [document] = useState(
    () => initialContent ?? createEmptyDocument(),
  );

  const extensions = useMemo(
    () => [
      ...createEditorExtensions(placeholder),
      slashCommand,
    ],
    [placeholder],
  );

  useEffect(() => {
    editor?.setEditable(!disabled, false);
  }, [editor, disabled]);

  const exceedsLimit = characterCount > maxLength;

  const approachingLimit =
    characterCount >= maxLength * 0.9;

  return (
    <div
      className={cn(
        "overflow-hidden rounded-xl border bg-card",
        (invalid || exceedsLimit) &&
          "border-destructive",
        className,
      )}
    >
      <EditorToolbar
        editor={editor}
        disabled={disabled}
      />

      <EditorRoot>
        <EditorContent
          initialContent={document}
          extensions={extensions}
          immediatelyRender={false}
          editable={!disabled}
          onCreate={({ editor }) => {
            setEditor(editor);

            setCharacterCount(
              getEditorValue(editor).text.length,
            );
          }}
          onUpdate={({ editor }) => {
            const value = getEditorValue(editor);

            setCharacterCount(value.text.length);

            onChange(value);
          }}
          onTransaction={() => {
            setRevision((value) => value + 1);
          }}
          onBlur={() => {
            onBlur?.();
          }}
          editorProps={{
            handleDOMEvents: {
              keydown: (_view, event) =>
                handleCommandNavigation(event),
            },
            attributes: {
              ...(id ? { id } : {}),
              role: "textbox",
              "aria-label": "Content",
              "aria-multiline": "true",
              "aria-invalid": String(
                invalid || exceedsLimit,
              ),
              class: cn(
                "devnexus-rich-text",
                "min-h-[240px] px-5 py-4",
                "focus:outline-none",
                "sm:px-6",
              ),
            },
          }}
        >
          <EditorCommand
            className="
              z-50
              max-h-[min(340px,50vh)]
              w-72 max-w-[calc(100vw-2rem)]
              overflow-y-auto rounded-xl
              border bg-popover p-1.5
              text-popover-foreground shadow-xl
            "
          >
            <EditorCommandEmpty
              className="
                px-3 py-2 text-sm
                text-muted-foreground
              "
            >
              No matching commands
            </EditorCommandEmpty>

            <EditorCommandList>
              {suggestionItems.map((item) => (
                <EditorCommandItem
                  key={item.title}
                  value={[
                    item.title,
                    ...(item.searchTerms ?? []),
                  ].join(" ")}
                  onCommand={(value) => {
                    item.command?.(value);
                  }}
                  className="
                    flex w-full cursor-pointer
                    items-center gap-3 rounded-lg
                    px-2 py-2 text-left
                    transition-colors
                    hover:bg-accent
                    aria-selected:bg-accent
                  "
                >
                  <div
                    className="
                      flex h-9 w-9 shrink-0
                      items-center justify-center
                      rounded-md border bg-background
                    "
                  >
                    {item.icon}
                  </div>

                  <div>
                    <p className="text-sm font-medium">
                      {item.title}
                    </p>

                    <p
                      className="
                        text-xs text-muted-foreground
                      "
                    >
                      {item.description}
                    </p>
                  </div>
                </EditorCommandItem>
              ))}
            </EditorCommandList>
          </EditorCommand>

          {editor && !disabled && (
            <BubbleMenu
              editor={editor}
              tippyOptions={{
                duration: 140,
                placement: "top",
                zIndex: 45,
                appendTo: () => document.body,
              }}
              shouldShow={({
                editor,
                view,
                state,
                from,
                to,
              }) =>
                editor.isEditable &&
                view.hasFocus() &&
                !editor.isActive("codeBlock") &&
                !state.selection.empty &&
                Boolean(
                  state.doc.textBetween(from, to).trim(),
                )
              }
            >
              <EditorToolbar
                editor={editor}
                disabled={disabled}
                floating
              />
            </BubbleMenu>
          )}
        </EditorContent>
      </EditorRoot>

      <div
        className="
          flex flex-wrap items-center
          justify-between gap-2 border-t
          px-4 py-2 text-xs text-muted-foreground
        "
      >
        <span>Type / for formatting commands</span>

        <span
          className={cn(
            "font-medium tabular-nums",
            approachingLimit &&
              !exceedsLimit &&
              "text-amber-600 dark:text-amber-400",
            exceedsLimit && "text-destructive",
          )}
        >
          {characterCount.toLocaleString()} /{" "}
          {maxLength.toLocaleString()}
        </span>
      </div>
    </div>
  );
}
