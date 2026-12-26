import type { ContentType } from "@/types/content";
import type {
  RichTextDocument,
  RichTextValue,
} from "@/lib/rich-text";
import { create } from "zustand";
import { devtools, persist } from "zustand/middleware";

interface QuestionDraft {
  title: string;
  description: string;
  descriptionDocument?: RichTextDocument;
  tags: string[];
}

interface UserDraft {
  question: QuestionDraft;
  answers: Record<string, string>;
  answerDocuments?: Record<
    string,
    RichTextDocument
  >;
}

interface DraftState {
  drafts: Record<string, UserDraft>;
  draftContentTypes: Record<string, ContentType>;
  answerDraftImages: Record<
    string,
    Record<string, string[]>
  >;

  setQuestionTitle: (userId: string, title: string) => void;

  setQuestionDescription: (
    userId: string,
    description: string
  ) => void;

  setQuestionDraftContent: (
    userId: string,
    value: RichTextValue,
  ) => void;

  setTags: (userId: string, tags: string[]) => void;

  addTag: (userId: string, tag: string) => void;

  removeTag: (userId: string, tag: string) => void;

  setAnswerDraft: (
    userId: string,
    questionId: string,
    answer: string
  ) => void;

  setAnswerDraftContent: (
    userId: string,
    questionId: string,
    value: RichTextValue,
  ) => void;

  resetQuestionDraft: (userId: string) => void;

  resetAnswerDraft: (
    userId: string,
    questionId: string
  ) => void;

  clearUserDrafts: (userId: string) => void;
  setDraftContentType: (
    userId: string,
    contentType: ContentType
  ) => void;
  clearDraftContentType: (userId: string) => void;
  setAnswerDraftImages: (
    userId: string,
    questionId: string,
    imageIds: string[]
  ) => void;
  clearAnswerDraftImages: (
    userId: string,
    questionId?: string
  ) => void;
}

const createEmptyQuestion = (): QuestionDraft => ({
  title: "",
  description: "",
  tags: [],
});

const createEmptyDraft = (): UserDraft => ({
  question: createEmptyQuestion(),
  answers: {},
});

export const useDraftStore = create<DraftState>()(
  devtools(
    persist(
      (set) => ({
        drafts: {},
        draftContentTypes: {},
        answerDraftImages: {},

        setQuestionTitle: (userId, title) =>
          set((state) => {
            const draft =
              state.drafts[userId] ?? createEmptyDraft();

            return {
              drafts: {
                ...state.drafts,
                [userId]: {
                  ...draft,
                  question: {
                    ...draft.question,
                    title,
                  },
                },
              },
            };
          }),

        setQuestionDescription: (userId, description) =>
          set((state) => {
            const draft =
              state.drafts[userId] ?? createEmptyDraft();

            return {
              drafts: {
                ...state.drafts,
                [userId]: {
                  ...draft,
                  question: {
                    ...draft.question,
                    description,
                    descriptionDocument: undefined,
                  },
                },
              },
            };
          }),

        setQuestionDraftContent: (userId, value) =>
          set((state) => {
            const draft =
              state.drafts[userId] ?? createEmptyDraft();

            return {
              drafts: {
                ...state.drafts,

                [userId]: {
                  ...draft,

                  question: {
                    ...draft.question,

                    description: value.text,

                    descriptionDocument: value.document,
                  },
                },
              },
            };
          }),

        setTags: (userId, tags) =>
          set((state) => {
            const draft =
              state.drafts[userId] ?? createEmptyDraft();

            return {
              drafts: {
                ...state.drafts,
                [userId]: {
                  ...draft,
                  question: {
                    ...draft.question,
                    tags: [
                      ...new Set(
                        tags
                          .map((tag) => tag.trim().toLowerCase())
                          .filter(Boolean)
                      ),
                    ],
                  },
                },
              },
            };
          }),

        addTag: (userId, tag) =>
          set((state) => {
            const draft =
              state.drafts[userId] ?? createEmptyDraft();

            const normalizedTag = tag.trim().toLowerCase();

            if (
              !normalizedTag ||
              draft.question.tags.includes(normalizedTag)
            ) {
              return state;
            }

            return {
              drafts: {
                ...state.drafts,
                [userId]: {
                  ...draft,
                  question: {
                    ...draft.question,
                    tags: [
                      ...draft.question.tags,
                      normalizedTag,
                    ],
                  },
                },
              },
            };
          }),

        removeTag: (userId, tag) =>
          set((state) => {
            const draft =
              state.drafts[userId] ?? createEmptyDraft();

            return {
              drafts: {
                ...state.drafts,
                [userId]: {
                  ...draft,
                  question: {
                    ...draft.question,
                    tags: draft.question.tags.filter(
                      (t) => t !== tag.trim().toLowerCase()
                    ),
                  },
                },
              },
            };
          }),

        setAnswerDraft: (userId, questionId, answer) =>
          set((state) => {
            const draft =
              state.drafts[userId] ?? createEmptyDraft();

            const answerDocuments = {
              ...draft.answerDocuments,
            };

            delete answerDocuments[questionId];

            return {
              drafts: {
                ...state.drafts,
                [userId]: {
                  ...draft,
                  answers: {
                    ...draft.answers,
                    [questionId]: answer,
                  },
                  answerDocuments,
                },
              },
            };
          }),

        setAnswerDraftContent: (
          userId,
          questionId,
          value,
        ) =>
          set((state) => {
            const draft =
              state.drafts[userId] ?? createEmptyDraft();

            return {
              drafts: {
                ...state.drafts,

                [userId]: {
                  ...draft,

                  answers: {
                    ...draft.answers,
                    [questionId]: value.text,
                  },

                  answerDocuments: {
                    ...draft.answerDocuments,
                    [questionId]: value.document,
                  },
                },
              },
            };
          }),

        resetQuestionDraft: (userId) =>
          set((state) => {
            const draft =
              state.drafts[userId] ?? createEmptyDraft();

            return {
              drafts: {
                ...state.drafts,
                [userId]: {
                  ...draft,
                  question: createEmptyQuestion(),
                },
              },
            };
          }),

        resetAnswerDraft: (userId, questionId) =>
          set((state) => {
            const draft = state.drafts[userId];

            if (!draft) return state;

            const answers = { ...draft.answers };

            const answerDocuments = {
              ...draft.answerDocuments,
            };

            delete answers[questionId];
            delete answerDocuments[questionId];

            return {
              drafts: {
                ...state.drafts,
                [userId]: {
                  ...draft,
                  answers,
                  answerDocuments,
                },
              },
            };
          }),

        clearUserDrafts: (userId) =>
          set((state) => {
            const drafts = { ...state.drafts };

            delete drafts[userId];

            return { drafts };
          }),

        setDraftContentType: (userId, contentType) =>
          set((state) => ({
            draftContentTypes: {
              ...state.draftContentTypes,
              [userId]: contentType,
            },
          })),

        clearDraftContentType: (userId) =>
          set((state) => {
            const next = { ...state.draftContentTypes };

            delete next[userId];

            return {
              draftContentTypes: next,
            };
          }),

        setAnswerDraftImages: (userId, questionId, imageIds) =>
          set((state) => ({
            answerDraftImages: {
              ...state.answerDraftImages,
              [userId]: {
                ...state.answerDraftImages[userId],
                [questionId]: [...new Set(imageIds)].slice(0, 10),
              },
            },
          })),

        clearAnswerDraftImages: (userId, questionId) =>
          set((state) => {
            const next = { ...state.answerDraftImages };

            if (questionId === undefined) {
              delete next[userId];
            } else {
              const userImages = { ...next[userId] };

              delete userImages[questionId];

              if (Object.keys(userImages).length === 0) {
                delete next[userId];
              } else {
                next[userId] = userImages;
              }
            }

            return { answerDraftImages: next };
          }),
      }),
      {
        name: "devnexus-drafts",

        partialize: (state) => ({
          drafts: state.drafts,
          draftContentTypes: state.draftContentTypes,
          answerDraftImages: state.answerDraftImages,
        }),
      }
    ),
    {
      name: "DraftStore",
      enabled: process.env.NODE_ENV === "development",
    }
  )
);
