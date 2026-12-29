"use client";

import { useState } from "react";

import {
  Bold,
  Italic,
  Strikethrough,
  Code,
  Code2,
  List,
  ListOrdered,
  CheckSquare,
  TextQuote,
  Minus,
  Link2,
  Undo,
  Redo,
  type LucideIcon,
} from "lucide-react";

import type { EditorInstance } from "novel";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

import { isSafeLink } from "@/lib/rich-text";
import { cn } from "@/lib/utils";

import { editorCodeLanguages } from "./extensions";

interface ToolbarButtonProps {
  icon: LucideIcon;
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

function ToolbarButton({
  icon: Icon,
  label,
  active,
  disabled,
  onClick,
}: ToolbarButtonProps) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(event) => {
        event.preventDefault();
      }}
      onClick={onClick}
      className={cn(
        "h-8 w-8 shrink-0 rounded-md",
        "transition-colors motion-safe:active:scale-90",
        active
          ? "bg-primary/10 text-primary hover:text-primary"
          : "text-muted-foreground hover:text-foreground",
      )}
    >
      <Icon className="h-4 w-4" />
    </Button>
  );
}

function ToolbarSeparator() {
  return (
    <span
      aria-hidden="true"
      className="mx-1 h-5 w-px shrink-0 bg-border"
    />
  );
}

interface FormattingButtonsProps {
  editor: EditorInstance;
  disabled: boolean;
}

function FormattingButtons({
  editor,
  disabled,
}: FormattingButtonsProps) {
  return (
    <>
      <ToolbarButton
        icon={Bold}
        label="Bold (Ctrl+B)"
        active={editor.isActive("bold")}
        disabled={
          disabled || !editor.can().toggleBold()
        }
        onClick={() =>
          editor.chain().focus().toggleBold().run()
        }
      />

      <ToolbarButton
        icon={Italic}
        label="Italic (Ctrl+I)"
        active={editor.isActive("italic")}
        disabled={
          disabled || !editor.can().toggleItalic()
        }
        onClick={() =>
          editor.chain().focus().toggleItalic().run()
        }
      />

      <ToolbarButton
        icon={Strikethrough}
        label="Strikethrough"
        active={editor.isActive("strike")}
        disabled={
          disabled || !editor.can().toggleStrike()
        }
        onClick={() =>
          editor.chain().focus().toggleStrike().run()
        }
      />

      <ToolbarButton
        icon={Code}
        label="Inline code"
        active={editor.isActive("code")}
        disabled={
          disabled || !editor.can().toggleCode()
        }
        onClick={() =>
          editor.chain().focus().toggleCode().run()
        }
      />
    </>
  );
}

interface EditorToolbarProps {
  editor: EditorInstance | null;
  disabled?: boolean;
  floating?: boolean;
}

export default function EditorToolbar({
  editor,
  disabled = false,
  floating = false,
}: EditorToolbarProps) {
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [linkError, setLinkError] = useState("");

  if (!editor) {
    return floating ? null : (
      <div className="h-12 border-b bg-muted/30" />
    );
  }

  const blocked = disabled || !editor.isEditable;

  const inCodeBlock = editor.isActive("codeBlock");

  const blockType = inCodeBlock
    ? "codeBlock"
    : editor.isActive("heading", { level: 1 })
      ? "h1"
      : editor.isActive("heading", { level: 2 })
        ? "h2"
        : editor.isActive("heading", { level: 3 })
          ? "h3"
          : "paragraph";

  const language = String(
    editor.getAttributes("codeBlock").language ?? "",
  );

  function openLinkDialog() {
    if (!editor || blocked) return;

    setLinkUrl(
      String(editor.getAttributes("link").href ?? ""),
    );

    setLinkError("");
    setLinkOpen(true);
  }

  function saveLink() {
    if (!editor || blocked) return;

    const url = linkUrl.trim();

    if (!isSafeLink(url)) {
      setLinkError(
        "Enter a valid http:// or https:// URL.",
      );

      return;
    }

    const chain = editor.chain();

    if (editor.state.selection.empty) {
      chain.extendMarkRange("link");
    }

    const success = chain
      .setLink({ href: url })
      .run();

    if (!success) {
      setLinkError("Select some text to add a link.");
      return;
    }

    setLinkOpen(false);
  }

  function removeLink() {
    if (!editor || blocked) return;

    const chain = editor.chain();

    if (editor.state.selection.empty) {
      chain.extendMarkRange("link");
    }

    chain.unsetLink().run();

    setLinkOpen(false);
  }

  if (floating) {
    return (
      <div
        role="group"
        aria-label="Selected text formatting"
        className="flex items-center gap-0.5
          rounded-xl border bg-popover p-1.5 shadow-xl"
      >
        <FormattingButtons
          editor={editor}
          disabled={blocked}
        />
      </div>
    );
  }

  return (
    <>
      <div className="border-b bg-muted/20">
        <div
          role="group"
          aria-label="Text formatting"
          className="flex flex-wrap items-center
            gap-1 px-3 py-2"
        >
          <select
            aria-label="Text style"
            value={blockType}
            disabled={blocked}
            onChange={(event) => {
              const value = event.target.value;
              const chain = editor.chain().focus();

              switch (value) {
                case "h1":
                  chain.setHeading({ level: 1 }).run();
                  break;

                case "h2":
                  chain.setHeading({ level: 2 }).run();
                  break;

                case "h3":
                  chain.setHeading({ level: 3 }).run();
                  break;

                case "codeBlock":
                  chain.setCodeBlock().run();
                  break;

                default:
                  chain.setParagraph().run();
              }
            }}
            className="h-8 rounded-md border
              bg-background px-2 text-xs
              focus:outline-none focus:ring-2
              focus:ring-ring disabled:opacity-50"
          >
            <option value="paragraph">Paragraph</option>
            <option value="h1">Heading 1</option>
            <option value="h2">Heading 2</option>
            <option value="h3">Heading 3</option>
            <option value="codeBlock">Code block</option>
          </select>

          <ToolbarSeparator />

          <FormattingButtons
            editor={editor}
            disabled={blocked}
          />

          <ToolbarButton
            icon={Link2}
            label="Insert or edit link"
            active={editor.isActive("link")}
            disabled={
              blocked ||
              inCodeBlock ||
              (
                editor.state.selection.empty &&
                !editor.isActive("link")
              )
            }
            onClick={openLinkDialog}
          />

          <ToolbarSeparator />

          <ToolbarButton
            icon={List}
            label="Bullet list"
            active={editor.isActive("bulletList")}
            disabled={
              blocked || !editor.can().toggleBulletList()
            }
            onClick={() =>
              editor.chain().focus().toggleBulletList().run()
            }
          />

          <ToolbarButton
            icon={ListOrdered}
            label="Numbered list"
            active={editor.isActive("orderedList")}
            disabled={
              blocked || !editor.can().toggleOrderedList()
            }
            onClick={() =>
              editor.chain().focus().toggleOrderedList().run()
            }
          />

          <ToolbarButton
            icon={CheckSquare}
            label="Task list"
            active={editor.isActive("taskList")}
            disabled={
              blocked || !editor.can().toggleTaskList()
            }
            onClick={() =>
              editor.chain().focus().toggleTaskList().run()
            }
          />

          <ToolbarButton
            icon={TextQuote}
            label="Blockquote"
            active={editor.isActive("blockquote")}
            disabled={
              blocked || !editor.can().toggleBlockquote()
            }
            onClick={() =>
              editor.chain().focus().toggleBlockquote().run()
            }
          />

          <ToolbarButton
            icon={Code2}
            label="Code block"
            active={inCodeBlock}
            disabled={
              blocked || !editor.can().toggleCodeBlock()
            }
            onClick={() =>
              editor.chain().focus().toggleCodeBlock().run()
            }
          />

          <ToolbarButton
            icon={Minus}
            label="Divider"
            disabled={
              blocked || !editor.can().setHorizontalRule()
            }
            onClick={() =>
              editor.chain().focus().setHorizontalRule().run()
            }
          />

          <ToolbarSeparator />

          <ToolbarButton
            icon={Undo}
            label="Undo"
            disabled={blocked || !editor.can().undo()}
            onClick={() =>
              editor.chain().focus().undo().run()
            }
          />

          <ToolbarButton
            icon={Redo}
            label="Redo"
            disabled={blocked || !editor.can().redo()}
            onClick={() =>
              editor.chain().focus().redo().run()
            }
          />
        </div>

        {inCodeBlock && (
          <div
            className="flex flex-wrap items-center
              gap-2 border-t px-3 py-2
              motion-safe:animate-in
              motion-safe:fade-in duration-150"
          >
            <Code2 className="h-4 w-4 text-primary" />

            <span className="text-xs font-medium
              text-muted-foreground">
              Code language
            </span>

            <select
              aria-label="Programming language"
              value={language}
              disabled={blocked}
              onChange={(event) => {
                editor
                  .chain()
                  .focus()
                  .updateAttributes("codeBlock", {
                    language: event.target.value || null,
                  })
                  .run();
              }}
              className="h-8 rounded-md border
                bg-background px-2 text-xs
                focus:outline-none focus:ring-2
                focus:ring-ring disabled:opacity-50"
            >
              {!editorCodeLanguages.some(
                (item) => item.value === language,
              ) && (
                <option value={language}>
                  {language}
                </option>
              )}

              {editorCodeLanguages.map((item) => (
                <option
                  key={item.value}
                  value={item.value}
                >
                  {item.label}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <Dialog
        open={linkOpen}
        onOpenChange={setLinkOpen}
      >
        <DialogContent
          className="sm:max-w-md"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            editor.commands.focus();
          }}
        >
          <DialogHeader>
            <DialogTitle>Insert link</DialogTitle>

            <DialogDescription>
              Add a link to the selected text.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <Label htmlFor="editor-link-url">
              Link URL
            </Label>

            <Input
              id="editor-link-url"
              value={linkUrl}
              placeholder="https://example.com"
              type="url"
              disabled={blocked}
              aria-invalid={Boolean(linkError)}
              onChange={(event) => {
                setLinkUrl(event.target.value);
                setLinkError("");
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  saveLink();
                }
              }}
            />

            {linkError && (
              <p
                role="alert"
                className="text-xs text-destructive"
              >
                {linkError}
              </p>
            )}
          </div>

          <DialogFooter>
            {editor.isActive("link") && (
              <Button
                type="button"
                variant="outline"
                disabled={blocked}
                onClick={removeLink}
                className="text-destructive"
              >
                Remove link
              </Button>
            )}

            <Button
              type="button"
              variant="outline"
              onClick={() => setLinkOpen(false)}
            >
              Cancel
            </Button>

            <Button
              type="button"
              disabled={blocked}
              onClick={saveLink}
            >
              Apply link
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
