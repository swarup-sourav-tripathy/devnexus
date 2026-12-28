"use client";

import {
  useRef,
  useState,
  type FormEvent,
} from "react";

import { Loader2 } from "lucide-react";

import TextEditor from "@/components/Text-Editor/EditorText";

import { Button } from "@/components/ui/button";

import { ApiError } from "@/lib/api-client";

import {
  createEmptyDocument,
  type RichTextValue,
} from "@/lib/rich-text";

import {
  VALIDATION_LIMITS,
} from "@/validation/common.validation";

import {
  richTextValueSchema,
} from "@/validation/rich-text.validation";

import type { AnswerInput } from "@/types/api";

interface AnswerFormProps {
  initialValue: RichTextValue;

  onSubmit: (
    input: AnswerInput,
  ) => Promise<void>;

  onChange?: (
    value: RichTextValue,
  ) => void;

  onCancel?: () => void;

  submitLabel?: string;

  resetAfterSubmit?: boolean;
}

const maxLength =
  VALIDATION_LIMITS.answerContent;

export default function AnswerForm({
  initialValue,
  onSubmit,
  onChange,
  onCancel,
  submitLabel = "Post answer",
  resetAfterSubmit = false,
}: AnswerFormProps) {
  const [value, setValue] = useState(
    initialValue,
  );

  const [editorKey, setEditorKey] =
    useState(0);

  const [pending, setPending] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const submitLock = useRef(false);

  function handleChange(
    nextValue: RichTextValue,
  ) {
    setValue(nextValue);
    setError(null);

    onChange?.(nextValue);
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (submitLock.current) return;

    if (!value.text.trim()) {
      setError("Please write your answer.");
      return;
    }

    if (value.text.length > maxLength) {
      setError(
        `Answer cannot exceed ${maxLength.toLocaleString()} characters.`,
      );

      return;
    }

    const result =
      richTextValueSchema(maxLength)
        .safeParse(value.document);

    if (!result.success) {
      setError(
        result.error.issues[0]?.message ??
          "Invalid answer content.",
      );

      return;
    }

    submitLock.current = true;

    setPending(true);
    setError(null);

    try {
      await onSubmit({
        content: result.data.text,

        contentDocument:
          result.data.document,
      });

      if (resetAfterSubmit) {
        setValue({
          text: "",
          document: createEmptyDocument(),
        });

        setEditorKey(
          (previous) => previous + 1,
        );
      }
    } catch (error) {
      setError(
        error instanceof ApiError &&
        error.status >= 400 &&
        error.status < 500
          ? error.message
          : "Unable to save your answer. Please try again.",
      );
    } finally {
      submitLock.current = false;
      setPending(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4"
    >
      <TextEditor
        key={editorKey}
        initialContent={value.document}
        onChange={handleChange}
        placeholder="Explain your solution, include examples or share a code snippet..."
        maxLength={maxLength}
        disabled={pending}
        invalid={Boolean(error)}
      />

      {error && (
        <p
          role="alert"
          className="text-sm text-destructive"
        >
          {error}
        </p>
      )}

      <div className="flex justify-end gap-2">
        {onCancel && (
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={onCancel}
          >
            Cancel
          </Button>
        )}

        <Button
          type="submit"
          disabled={
            pending ||
            !value.text.trim() ||
            value.text.length > maxLength
          }
          className="gap-2"
        >
          {pending && (
            <Loader2 className="h-4 w-4 animate-spin" />
          )}

          {pending
            ? "Saving..."
            : submitLabel}
        </Button>
      </div>
    </form>
  );
}
