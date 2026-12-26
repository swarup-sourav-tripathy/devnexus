"use client";

import {
  Bold,
  Italic,
  Strikethrough,
  Code,
  List,
  ListOrdered,
  Undo,
  Redo,
  type LucideIcon,
} from "lucide-react";

import type { EditorInstance } from "novel";

import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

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
      onMouseDown={(event) =>
        event.preventDefault()
      }
      onClick={onClick}
      className={cn(
        "h-8 w-8 text-muted-foreground",
        active &&
          "bg-accent text-accent-foreground",
      )}
    >
      <Icon className="h-4 w-4" />
    </Button>
  );
}

interface EditorToolbarProps {
  editor: EditorInstance | null;
  disabled?: boolean;
}

export default function EditorToolbar({
  editor,
  disabled = false,
}: EditorToolbarProps) {
  if (!editor) {
    return null;
  }

  return (
    <div
      role="group"
      aria-label="Text formatting"
      className="
        flex flex-wrap items-center gap-1
        border-b bg-muted/30 px-3 py-2
      "
    >
      <ToolbarButton
        icon={Bold}
        label="Bold"
        active={editor.isActive("bold")}
        disabled={disabled || !editor.can().toggleBold()}
        onClick={() =>
          editor.chain().focus().toggleBold().run()
        }
      />

      <ToolbarButton
        icon={Italic}
        label="Italic"
        active={editor.isActive("italic")}
        disabled={disabled || !editor.can().toggleItalic()}
        onClick={() =>
          editor.chain().focus().toggleItalic().run()
        }
      />

      <ToolbarButton
        icon={Strikethrough}
        label="Strikethrough"
        active={editor.isActive("strike")}
        disabled={disabled || !editor.can().toggleStrike()}
        onClick={() =>
          editor.chain().focus().toggleStrike().run()
        }
      />

      <ToolbarButton
        icon={Code}
        label="Inline code"
        active={editor.isActive("code")}
        disabled={disabled || !editor.can().toggleCode()}
        onClick={() =>
          editor.chain().focus().toggleCode().run()
        }
      />

      <Separator
        orientation="vertical"
        className="mx-1 h-6"
      />

      <ToolbarButton
        icon={List}
        label="Bullet list"
        active={editor.isActive("bulletList")}
        disabled={disabled || !editor.can().toggleBulletList()}
        onClick={() =>
          editor.chain().focus().toggleBulletList().run()
        }
      />

      <ToolbarButton
        icon={ListOrdered}
        label="Numbered list"
        active={editor.isActive("orderedList")}
        disabled={disabled || !editor.can().toggleOrderedList()}
        onClick={() =>
          editor.chain().focus().toggleOrderedList().run()
        }
      />

      <Separator
        orientation="vertical"
        className="mx-1 h-6"
      />

      <ToolbarButton
        icon={Undo}
        label="Undo"
        disabled={disabled || !editor.can().undo()}
        onClick={() =>
          editor.chain().focus().undo().run()
        }
      />

      <ToolbarButton
        icon={Redo}
        label="Redo"
        disabled={disabled || !editor.can().redo()}
        onClick={() =>
          editor.chain().focus().redo().run()
        }
      />
    </div>
  );
}
