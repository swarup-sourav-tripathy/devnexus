"use client";

import { useState } from "react";

import { Loader2 } from "lucide-react";

import {
  Card,
  CardContent,
} from "@/components/ui/card";

import { useToast } from "@/components/ui/use-toast";

import {
  useCreateAnswer,
} from "@/hooks/mutations/useCreateAnswer";

import {
  useDraftHydrated,
} from "@/hooks/use-draft-hydrated";

import { useDraftStore } from "@/store/draft.store";

import {
  plainTextToDocument,
  type RichTextValue,
} from "@/lib/rich-text";

import {
  richTextValueSchema,
} from "@/validation/rich-text.validation";

import {
  VALIDATION_LIMITS,
} from "@/validation/common.validation";

import AnswerForm from "./AnswerForm";

interface AnswerComposerProps {
  userId: string;
  questionId: string;
}

function restoreAnswerDraft(
  userId: string,
  questionId: string,
): RichTextValue {
  const draft =
    useDraftStore.getState().drafts[userId];

  const text =
    draft?.answers[questionId] ?? "";

  const document =
    draft?.answerDocuments?.[questionId];

  if (document) {
    const restored =
      richTextValueSchema(
        VALIDATION_LIMITS.answerContent,
      ).safeParse(document);

    if (restored.success) {
      return restored.data;
    }
  }

  return {
    text,
    document: plainTextToDocument(text),
  };
}

function ComposerForm({
  userId,
  questionId,
}: AnswerComposerProps) {
  const { toast } = useToast();

  const create = useCreateAnswer();

  const setDraft = useDraftStore(
    (state) => state.setAnswerDraftContent,
  );

  const resetDraft = useDraftStore(
    (state) => state.resetAnswerDraft,
  );

  const clearDraftImages = useDraftStore(
    (state) =>
      state.clearAnswerDraftImages,
  );

  const [initialValue] = useState(
    () =>
      restoreAnswerDraft(
        userId,
        questionId,
      ),
  );

  return (
    <Card id="write-answer" className="scroll-mt-24">
      <CardContent className="space-y-4 p-5 sm:p-6">
        <h2 className="text-xl font-semibold">
          Your answer
        </h2>

        <AnswerForm
          initialValue={initialValue}
          resetAfterSubmit
          onChange={(value) => {
            setDraft(
              userId,
              questionId,
              value,
            );
          }}
          onSubmit={async (input) => {
            await create.mutateAsync({
              questionId,
              ...input,
            });

            resetDraft(
              userId,
              questionId,
            );

            clearDraftImages(
              userId,
              questionId,
            );

            toast({
              title: "Answer published",
            });
          }}
        />
      </CardContent>
    </Card>
  );
}

export default function AnswerComposer(
  props: AnswerComposerProps,
) {
  const hydrated = useDraftHydrated();

  if (!hydrated) {
    return (
      <div className="flex justify-center p-8">
        <Loader2
          aria-label="Restoring answer draft"
          className="h-5 w-5 animate-spin text-muted-foreground"
        />
      </div>
    );
  }

  return (
    <ComposerForm
      key={`${props.userId}:${props.questionId}`}
      {...props}
    />
  );
}
