"use client";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  ArrowLeft,
  CircleHelp,
  Lightbulb,
  Loader2,
  MessagesSquare,
  Plus,
  Save,
  X,
} from "lucide-react";

import {
  useForm,
  useWatch,
} from "react-hook-form";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/use-toast";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

import TextEditor from "@/components/Text-Editor/EditorText";

import { useAuth } from "@/providers/auth-provider";

import { useDraftStore } from "@/store/draft.store";
import { useDraftHydrated } from "@/hooks/use-draft-hydrated";

import {
  useCreateQuestion,
} from "@/hooks/mutations/useCreateQuestion";

import {
  useCreatePost,
} from "@/hooks/mutations/usePostMutations";

import {
  useUpdateQuestion,
} from "@/hooks/mutations/useQuestionMutations";

import {
  useUpdatePost,
} from "@/hooks/mutations/usePostMutations";

import {
  composerSchema,
  type ComposerInput,
} from "@/validation/composer.validation";

import {
  VALIDATION_LIMITS,
  tagSchema,
} from "@/validation/common.validation";

import {
  richTextValueSchema,
} from "@/validation/rich-text.validation";

import {
  createEmptyDocument,
  plainTextToDocument,
  type RichTextValue,
} from "@/lib/rich-text";

import { cn } from "@/lib/utils";
import { rememberPublishedItem } from "@/lib/published-feed";
import { mergeContentTags } from "@/lib/hashtags";

import { useUIStore } from "@/store/ui.store";

import type {
  FeedAuthor,
  Question,
  Post,
} from "@/types/api";

import type {
  ContentType,
} from "@/types/content";

const contentOptions = [
  {
    value: "doubt",
    label: "Doubt",
    description: "Ask a technical question",
    icon: CircleHelp,
  },
  {
    value: "discussion",
    label: "Discussion",
    description: "Start a conversation",
    icon: MessagesSquare,
  },
  {
    value: "suggestion",
    label: "Suggestion",
    description: "Share an idea or advice",
    icon: Lightbulb,
  },
] as const;

function emptyValues(): ComposerInput {
  return {
    contentType: "doubt",
    title: "",
    description: "",
    descriptionDocument: createEmptyDocument(),
    tags: [],
  };
}

function getEditValues(
  content: Question | Post,
): ComposerInput {
  const isQuestion =
    content.contentType === "doubt";

  const description = isQuestion
    ? content.description
    : content.content;

  const document = isQuestion
    ? content.descriptionDocument
    : content.contentDocument;

  return {
    contentType: content.contentType,

    title: content.title,

    description,

    descriptionDocument:
      document ??
      plainTextToDocument(description),

    tags: [...(content.manualTags ?? content.tags)],
  };
}

function restoreDraft(
  userId: string,
): ComposerInput {
  const state = useDraftStore.getState();

  const saved = state.drafts[userId]?.question;

  const contentType =
    state.draftContentTypes[userId] ?? "doubt";

  const description =
    saved?.description ?? "";

  const maxLength =
    contentType === "doubt"
      ? VALIDATION_LIMITS.questionDescription
      : VALIDATION_LIMITS.postContent;

  const restored = saved?.descriptionDocument
    ? richTextValueSchema(maxLength).safeParse(
        saved.descriptionDocument,
      )
    : null;

  return {
    contentType,

    title: saved?.title ?? "",

    description: restored?.success
      ? restored.data.text
      : description,

    descriptionDocument: restored?.success
      ? restored.data.document
      : plainTextToDocument(description),

    tags: saved?.tags ?? [],
  };
}

function ComposerForm({
  author,
  editing,
}: {
  author: FeedAuthor;
  editing?: Question | Post;
}) {
  const userId = author.id;
  const router = useRouter();
  const queryClient = useQueryClient();

  const isEditing = Boolean(editing);

  const destination = editing
    ? editing.contentType === "doubt"
      ? `/questions/${editing.id}`
      : `/posts/${editing.id}`
    : "/home";

  const { toast } = useToast();

  const [initialValues] = useState(
    () =>
      editing
        ? getEditValues(editing)
        : restoreDraft(userId),
  );

  const [editorKey, setEditorKey] = useState(0);

  const [tagText, setTagText] = useState("");

  const [tagError, setTagError] = useState("");

  const submitLock = useRef(false);

  const active = useRef(false);

  useEffect(() => {
    active.current = true;

    return () => {
      active.current = false;
    };
  }, []);

  const createQuestion = useCreateQuestion();

  const createPost = useCreatePost();

  const updateQuestion = useUpdateQuestion();

  const updatePost = useUpdatePost();

  const form = useForm<ComposerInput>({
    resolver: zodResolver(composerSchema),

    defaultValues: initialValues,

    mode: "onSubmit",

    reValidateMode: "onSubmit",
  });

  const contentType = useWatch({
    control: form.control,
    name: "contentType",
  });

  const tags = useWatch({
    control: form.control,
    name: "tags",
  }) ?? [];

  const descriptionDocument = useWatch({
    control: form.control,
    name: "descriptionDocument",
  });

  const visibleTags = mergeContentTags(
    tags,
    descriptionDocument,
  );

  const { errors, isSubmitting } =
    form.formState;

  const pending =
    isSubmitting ||
    createQuestion.isPending ||
    createPost.isPending ||
    updateQuestion.isPending ||
    updatePost.isPending;

  const contentLimit =
    contentType === "doubt"
      ? VALIDATION_LIMITS.questionDescription
      : VALIDATION_LIMITS.postContent;

  const titleLimit =
    contentType === "doubt"
      ? VALIDATION_LIMITS.questionTitle
      : VALIDATION_LIMITS.postTitle;

  function changeContentType(
    value: ContentType,
  ) {
    if (isEditing) return;

    form.setValue("contentType", value, {
      shouldDirty: true,
    });

    form.clearErrors();

    useDraftStore
      .getState()
      .setDraftContentType(userId, value);
  }

  function handleEditorChange(
    value: RichTextValue,
  ) {
    form.setValue(
      "description",
      value.text,
      { shouldDirty: true },
    );

    form.setValue(
      "descriptionDocument",
      value.document,
      { shouldDirty: true },
    );

    form.clearErrors([
      "description",
      "descriptionDocument",
    ]);

    if (!isEditing) {
      useDraftStore
        .getState()
        .setQuestionDraftContent(
          userId,
          value,
        );
    }
  }

  function addTag() {
    setTagError("");

    const result = tagSchema.safeParse(
      tagText,
    );

    if (!result.success) {
      setTagError(
        result.error.issues[0]?.message ??
          "Invalid tag",
      );

      return;
    }

    const tag = result.data;

    if (tags.includes(tag)) {
      setTagError("This tag is already added");
      return;
    }

    const next = [...tags, tag];

    if (
      mergeContentTags(
        next,
        descriptionDocument,
      ).length > VALIDATION_LIMITS.questionTags
    ) {
      setTagError(
        `You can add at most ${VALIDATION_LIMITS.questionTags} tags.`,
      );

      return;
    }

    form.setValue("tags", next, {
      shouldDirty: true,
    });

    form.clearErrors("tags");

    if (!isEditing) {
      useDraftStore
        .getState()
        .setTags(userId, next);
    }

    setTagText("");
  }

  function removeTag(tag: string) {
    const next = tags.filter(
      (value) => value !== tag,
    );

    form.setValue("tags", next, {
      shouldDirty: true,
    });

    if (!isEditing) {
      useDraftStore
        .getState()
        .setTags(userId, next);
    }

    setTagError("");
  }

  function discardDraft() {
    if (isEditing) {
      router.replace(destination);
      return;
    }

    const store = useDraftStore.getState();

    store.resetQuestionDraft(userId);

    store.clearDraftContentType(userId);

    form.reset(emptyValues());

    setTagText("");

    setTagError("");

    // Remount the editor with an empty document.
    setEditorKey((key) => key + 1);
  }

  async function onSubmit(
    input: ComposerInput,
  ) {
    if (submitLock.current) return;

    if (tagText.trim()) {
      setTagError(
        "Add or clear the unfinished tag before continuing.",
      );

      return;
    }

    submitLock.current = true;

    try {
      if (editing) {
        if (editing.contentType === "doubt") {
          await updateQuestion.mutateAsync({
            id: editing.id,

            input: {
              title: input.title,

              description: input.description,

              descriptionDocument:
                input.descriptionDocument,

              tags: input.tags,
            },
          });
        } else {
          await updatePost.mutateAsync({
            id: editing.id,

            input: {
              title: input.title,

              content: input.description,

              contentDocument:
                input.descriptionDocument,

              tags: input.tags,
            },
          });
        }

        if (!active.current) return;

        toast({
          title: "Changes saved",
          description:
            "Your content has been updated successfully.",
        });

        router.replace(destination);

        return;
      }

      const published =
        input.contentType === "doubt"
          ? await createQuestion.mutateAsync({
          title: input.title,

          description: input.description,

          descriptionDocument:
            input.descriptionDocument,

          tags: input.tags,
            })
          : await createPost.mutateAsync({
          title: input.title,

          category: input.contentType,

          content: input.description,

          contentDocument:
            input.descriptionDocument,

          tags: input.tags,
            });

      if (!active.current) return;

      rememberPublishedItem(
        queryClient,
        author,
        published,
      );

      // Ensure the newly created content is visible
      // under the selected category.
      useUIStore
        .getState()
        .setFeedContentType(input.contentType);

      const store = useDraftStore.getState();

      store.resetQuestionDraft(userId);

      store.clearDraftContentType(userId);

      toast({
        title: "Content published",
        description:
          "Your content has been published successfully.",
      });

      router.replace("/home");
    } catch (error) {
      if (!active.current) return;

      toast({
        variant: "destructive",

        title: isEditing
          ? "Unable to save changes"
          : "Unable to publish",

        description:
          error instanceof Error
            ? error.message
          : isEditing
            ? "Your changes have been retained in the editor."
            : "Your draft has been retained. Please try again.",
      });
    } finally {
      submitLock.current = false;
    }
  }

  const contentError =
    typeof errors.description?.message === "string"
      ? errors.description.message
      : typeof errors.descriptionDocument?.message === "string"
        ? errors.descriptionDocument.message
        : "";

  const tagsErrorMessage =
    typeof errors.tags?.message === "string"
      ? errors.tags.message
      : "";

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">

      <Button
        asChild
        variant="ghost"
        className="mb-5 -ml-2 gap-2"
      >
        <Link href={destination}>
          <ArrowLeft className="h-4 w-4" />
          {isEditing
            ? "Back to content"
            : "Back to community"}
        </Link>
      </Button>

      <h1 className="text-3xl font-semibold tracking-tight">
        {isEditing
          ? `Edit ${editing?.contentType}`
          : "Create content"}
      </h1>

      {!isEditing && (
        <p className="mt-2 text-sm text-muted-foreground">
          Ask questions, exchange knowledge and
          contribute to the developer community.
        </p>
      )}

      <form
        onSubmit={(event) => {
          void form.handleSubmit(onSubmit)(event);
        }}
        className="mt-8 space-y-7"
      >
        {/* Content type */}

        <fieldset disabled={pending || isEditing}>
          <legend className="mb-3 text-sm font-medium">
            Content type
          </legend>

          <div className="grid gap-3 sm:grid-cols-3">
            {contentOptions.map((option) => {
              const Icon = option.icon;

              const activeType =
                contentType === option.value;

              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={activeType}
                  onClick={() =>
                    changeContentType(option.value)
                  }
                  className={cn(
                    "rounded-xl border bg-card p-4 text-left",
                    "transition-colors hover:border-primary/50",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    "disabled:pointer-events-none disabled:opacity-60",

                    activeType &&
                      "border-primary bg-primary/5",
                  )}
                >
                  <Icon
                    className={cn(
                      "mb-3 h-5 w-5",
                      activeType
                        ? "text-primary"
                        : "text-muted-foreground",
                    )}
                  />

                  <p className="text-sm font-semibold">
                    {option.label}
                  </p>

                  <p className="mt-1 text-xs text-muted-foreground">
                    {option.description}
                  </p>
                </button>
              );
            })}
          </div>
        </fieldset>

        <div className="space-y-6 rounded-xl border bg-card p-5 sm:p-7">

          {/* Title */}

          <div className="space-y-2">
            <Label htmlFor="compose-title">
              Title
            </Label>

            <Input
              id="compose-title"
              disabled={pending}
              maxLength={titleLimit}
              placeholder="Enter a descriptive title"
              aria-invalid={Boolean(errors.title)}
              {...form.register("title", {
                onChange: (event) => {
                  if (!isEditing) {
                    useDraftStore
                      .getState()
                      .setQuestionTitle(
                        userId,
                        event.target.value,
                      );
                  }
                },
              })}
            />

            {errors.title?.message && (
              <p
                role="alert"
                className="text-sm text-destructive"
              >
                {errors.title.message}
              </p>
            )}
          </div>

          {/* Rich-text content */}

          <div className="space-y-2">
            <Label htmlFor="compose-description">
              Content
            </Label>

            <TextEditor
              key={editorKey}
              id="compose-description"
              initialContent={form.getValues(
                "descriptionDocument",
              )}
              onChange={handleEditorChange}
              disabled={pending}
              invalid={Boolean(contentError)}
              maxLength={contentLimit}
              placeholder="Start writing, or type / for commands..."
            />

            {contentError && (
              <p
                role="alert"
                className="text-sm text-destructive"
              >
                {contentError}
              </p>
            )}
          </div>

          {/* Tags */}

          <div className="space-y-3">
            <Label htmlFor="compose-tag">
              Tags
            </Label>

            <div className="flex gap-2">
              <Input
                id="compose-tag"
                value={tagText}
                disabled={pending}
                maxLength={35}
                placeholder="e.g. react, typescript"
                onChange={(event) => {
                  setTagText(event.target.value);
                  setTagError("");
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    addTag();
                  }
                }}
              />

              <Button
                type="button"
                variant="outline"
                disabled={
                  pending ||
                  !tagText.trim() ||
                  tags.length >=
                    VALIDATION_LIMITS.questionTags
                }
                onClick={addTag}
                className="gap-1.5"
              >
                <Plus className="h-4 w-4" />
                Add
              </Button>
            </div>

            <div className="flex flex-wrap gap-2">
              {visibleTags.map((tag) => (
                <span
                  key={tag}
                  className="
                    inline-flex items-center gap-2
                    rounded-md border bg-muted/50
                    px-2.5 py-1 text-xs font-medium
                  "
                >
                  #{tag}

                    {tags.includes(tag) && (
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => removeTag(tag)}
                        aria-label={`Remove ${tag}`}
                        className="rounded-sm hover:text-destructive"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                </span>
              ))}
            </div>

            <p className="text-xs text-muted-foreground">
              {visibleTags.length} /{" "}
              {VALIDATION_LIMITS.questionTags} tags.
            </p>

            {(tagError || tagsErrorMessage) && (
              <p
                role="alert"
                className="text-sm text-destructive"
              >
                {tagError || tagsErrorMessage}
              </p>
            )}
          </div>
        </div>

        {/* Draft and publish controls */}

        <div className="flex flex-wrap items-center justify-between gap-4">

          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Save className="h-4 w-4" />

            {isEditing
              ? "Changes are saved when you submit."
              : "Drafts are saved in this browser"}
          </div>

          <div className="flex items-center gap-3">
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  disabled={pending}
                >
                  {isEditing ? "Cancel" : "Discard draft"}
                </Button>
              </AlertDialogTrigger>

              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>
                    {isEditing
                      ? "Discard your changes?"
                      : "Discard your draft?"}
                  </AlertDialogTitle>

                  <AlertDialogDescription>
                    {isEditing
                      ? "Your unsaved changes will be discarded. The published content will remain unchanged."
                      : "Your current unpublished content will be cleared from this browser."}
                  </AlertDialogDescription>
                </AlertDialogHeader>

                <AlertDialogFooter>
                  <AlertDialogCancel>
                    Continue editing
                  </AlertDialogCancel>

                  <AlertDialogAction
                    onClick={discardDraft}
                  >
                    Discard
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>

            <Button
              type="submit"
              disabled={pending}
              className="min-w-28 gap-2"
            >
              {pending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {isEditing
                    ? "Saving..."
                    : "Publishing"}
                </>
              ) : isEditing ? (
                "Save changes"
              ) : (
                "Publish"
              )}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}

export default function CreateContent({
  viewer,
  editing,
}: {
  viewer: FeedAuthor;
  editing?: Question | Post;
}) {
  const { user, isReady } = useAuth();

  const hydrated = useDraftHydrated();

  if (
    !isReady ||
    (!editing && !hydrated)
  ) {
    return (
      <div className="flex min-h-[300px] items-center justify-center">
        <Loader2
          aria-label="Loading editor"
          className="h-6 w-6 animate-spin text-muted-foreground"
        />
      </div>
    );
  }

  if (
    user?.id !== viewer.id ||
    (editing && editing.authorId !== user.id)
  ) {
    return (
      <div className="mx-auto max-w-lg space-y-4 p-8 text-center">
        <p>
          Your session has changed or you do not
          have permission to edit this content.
        </p>

        <Button asChild>
          <Link href="/home">
            Return to community
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <ComposerForm
      key={
        editing
          ? `edit-${viewer.id}-${editing.id}`
          : `create-${viewer.id}`
      }
      author={viewer}
      editing={editing}
    />
  );
}
