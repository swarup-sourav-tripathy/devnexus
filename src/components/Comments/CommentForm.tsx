"use client";

import {
  useRef,
  useState,
  type FormEvent,
} from "react";

import { Loader2, Send } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

import { ApiError } from "@/lib/api-client";

import {
  VALIDATION_LIMITS,
} from "@/validation/common.validation";

interface CommentFormProps {
  initialValue?: string;

  placeholder?: string;
  submitLabel?: string;

  onSubmit: (
    content: string,
  ) => Promise<void>;

  onCancel?: () => void;
}

const maxLength =
  VALIDATION_LIMITS.commentContent;

export default function CommentForm({
  initialValue = "",
  placeholder = "Write a comment...",
  submitLabel = "Comment",
  onSubmit,
  onCancel,
}: CommentFormProps) {
  const [content, setContent] =
    useState(initialValue);

  const [pending, setPending] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const submitLock = useRef(false);

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (
      submitLock.current ||
      !content.trim() ||
      content.length > maxLength
    ) {
      return;
    }

    submitLock.current = true;
    setPending(true);
    setError(null);

    try {
      await onSubmit(content);

      setContent("");
    } catch (error) {
      setError(
        error instanceof ApiError &&
        error.status >= 400 &&
        error.status < 500
          ? error.message
          : "Unable to save comment. Please try again.",
      );
    } finally {
      setPending(false);
      submitLock.current = false;
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-2"
    >
      <Textarea
        value={content}
        placeholder={placeholder}
        aria-label={placeholder}
        aria-invalid={Boolean(error)}
        maxLength={maxLength}
        disabled={pending}
        rows={3}
        className="min-h-20 resize-y rounded-lg bg-background text-sm
          focus-visible:ring-1"
        onChange={(event) => {
          setContent(event.target.value);
          setError(null);
        }}
      />

      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}

      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground">
          {content.length}/{maxLength}
        </span>

        <div className="flex items-center gap-2">
          {onCancel && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={pending}
              onClick={onCancel}
            >
              Cancel
            </Button>
          )}

          <Button
            type="submit"
            size="sm"
            className="gap-2"
            disabled={
              pending ||
              !content.trim() ||
              content.length > maxLength
            }
          >
            {pending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Send className="h-3.5 w-3.5" />
            )}

            {pending ? "Saving..." : submitLabel}
          </Button>
        </div>
      </div>
    </form>
  );
}
