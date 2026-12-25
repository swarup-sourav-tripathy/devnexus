import { relations } from "drizzle-orm";
import { profiles } from "./profiles";
import { tags, profileTags } from "./tags";
import { questions, questionTags } from "./questions";
import { posts, postTags } from "./posts";
import { reposts } from "./reposts";
import { answers } from "./answers";
import { comments } from "./comments";
import {
  questionVotes,
  answerVotes,
  postLikes,
  bookmarks,
  follows,
} from "./engagement";
import { notifications } from "./notifications";
import { files, uploadReservations } from "./drive";
import { plans, subscriptions, payments } from "./billing";
import { usageCounters } from "./usage";
import {
  conversations,
  messages,
  messageAttachments,
  playgrounds,
  sandboxRuns,
} from "./ai";
import {
  communityEmbeddings,
  websiteDocuments,
  websiteEmbeddings,
  privateFileEmbeddings,
} from "./vectors";
import {
  publicMedia,
  questionImages,
  postImages,
  answerImages,
} from "./media";

// Optional Drizzle relational-query mappings. Database constraints are defined
// in the table files; relations alone do not create foreign keys.

export const profileTagsRelations = relations(profileTags, ({ one }) => ({
  user: one(profiles, {
    fields: [profileTags.userId],
    references: [profiles.id],
  }),
  tag: one(tags, { fields: [profileTags.tagId], references: [tags.id] }),
}));

export const profilesRelations = relations(profiles, ({ many }) => ({
  profileTags: many(profileTags),
  questions: many(questions),
  posts: many(posts),
  reposts: many(reposts),
  answers: many(answers),
  comments: many(comments),
  questionVotes: many(questionVotes),
  answerVotes: many(answerVotes),
  postLikes: many(postLikes),
  bookmarks: many(bookmarks),
  followingEdges: many(follows, { relationName: "followFrom" }),
  followerEdges: many(follows, { relationName: "followTo" }),
  notifications: many(notifications, { relationName: "notificationRecipient" }),
  sentNotifications: many(notifications, { relationName: "notificationActor" }),
  files: many(files),
  uploadReservations: many(uploadReservations),
  publicMedia: many(publicMedia),
  subscriptions: many(subscriptions),
  usageCounters: many(usageCounters),
  conversations: many(conversations),
  playgrounds: many(playgrounds),
  sandboxRuns: many(sandboxRuns),
}));

export const tagsRelations = relations(tags, ({ many }) => ({
  profileTags: many(profileTags),
  questionTags: many(questionTags),
  postTags: many(postTags),
}));

export const questionsRelations = relations(questions, ({ many, one }) => ({
  author: one(profiles, {
    fields: [questions.authorId],
    references: [profiles.id],
  }),
  questionTags: many(questionTags),
  answers: many(answers),
  comments: many(comments),
  votes: many(questionVotes),
  bookmarks: many(bookmarks),
  reposts: many(reposts),
  images: many(questionImages),
  embeddings: many(communityEmbeddings),
}));

export const questionTagsRelations = relations(questionTags, ({ one }) => ({
  question: one(questions, {
    fields: [questionTags.questionId],
    references: [questions.id],
  }),
  tag: one(tags, { fields: [questionTags.tagId], references: [tags.id] }),
}));

export const postsRelations = relations(posts, ({ many, one }) => ({
  author: one(profiles, {
    fields: [posts.authorId],
    references: [profiles.id],
  }),
  postTags: many(postTags),
  comments: many(comments),
  likes: many(postLikes),
  bookmarks: many(bookmarks),
  reposts: many(reposts),
  images: many(postImages),
  embeddings: many(communityEmbeddings),
}));

export const postTagsRelations = relations(postTags, ({ one }) => ({
  post: one(posts, { fields: [postTags.postId], references: [posts.id] }),
  tag: one(tags, { fields: [postTags.tagId], references: [tags.id] }),
}));

export const answersRelations = relations(
  answers,
  ({ many, one }) => ({
    question: one(questions, {
      fields: [answers.questionId],
      references: [questions.id],
    }),

    author: one(profiles, {
      fields: [answers.authorId],
      references: [profiles.id],
    }),

    comments: many(comments),

    votes: many(answerVotes),

    images: many(answerImages),

    embeddings: many(communityEmbeddings),
  })
);

export const commentsRelations = relations(
  comments,
  ({ one, many }) => ({
    author: one(profiles, {
      fields: [comments.authorId],
      references: [profiles.id],
    }),

    question: one(questions, {
      fields: [comments.questionId],
      references: [questions.id],
    }),

    answer: one(answers, {
      fields: [comments.answerId],
      references: [answers.id],
    }),

    post: one(posts, {
      fields: [comments.postId],
      references: [posts.id],
    }),

    parentComment: one(comments, {
      fields: [comments.parentCommentId],
      references: [comments.id],
      relationName: "commentReplies",
    }),

    replies: many(comments, {
      relationName: "commentReplies",
    }),
  })
);

export const questionVotesRelations = relations(questionVotes, ({ one }) => ({
  question: one(questions, {
    fields: [questionVotes.questionId],
    references: [questions.id],
  }),
  user: one(profiles, {
    fields: [questionVotes.userId],
    references: [profiles.id],
  }),
}));

export const answerVotesRelations = relations(answerVotes, ({ one }) => ({
  answer: one(answers, {
    fields: [answerVotes.answerId],
    references: [answers.id],
  }),
  user: one(profiles, {
    fields: [answerVotes.userId],
    references: [profiles.id],
  }),
}));

export const answerImagesRelations = relations(
  answerImages,
  ({ one }) => ({
    answer: one(answers, {
      fields: [
        answerImages.answerId,
        answerImages.userId,
      ],

      references: [
        answers.id,
        answers.authorId,
      ],
    }),

    media: one(publicMedia, {
      fields: [
        answerImages.mediaId,
        answerImages.userId,
      ],

      references: [
        publicMedia.id,
        publicMedia.userId,
      ],
    }),
  })
);

export const postLikesRelations = relations(postLikes, ({ one }) => ({
  post: one(posts, { fields: [postLikes.postId], references: [posts.id] }),
  user: one(profiles, {
    fields: [postLikes.userId],
    references: [profiles.id],
  }),
}));

export const bookmarksRelations = relations(bookmarks, ({ one }) => ({
  user: one(profiles, {
    fields: [bookmarks.userId],
    references: [profiles.id],
  }),
  question: one(questions, {
    fields: [bookmarks.questionId],
    references: [questions.id],
  }),
  post: one(posts, { fields: [bookmarks.postId], references: [posts.id] }),
}));

export const repostsRelations = relations(
  reposts,
  ({ one }) => ({
    user: one(profiles, {
      fields: [reposts.userId],
      references: [profiles.id],
    }),

    question: one(questions, {
      fields: [reposts.questionId],
      references: [questions.id],
    }),

    post: one(posts, {
      fields: [reposts.postId],
      references: [posts.id],
    }),
  }),
);

export const followsRelations = relations(follows, ({ one }) => ({
  follower: one(profiles, {
    fields: [follows.followerId],
    references: [profiles.id],
    relationName: "followFrom",
  }),
  following: one(profiles, {
    fields: [follows.followingId],
    references: [profiles.id],
    relationName: "followTo",
  }),
}));

export const notificationsRelations = relations(notifications, ({ one }) => ({
  recipient: one(profiles, {
    fields: [notifications.userId],
    references: [profiles.id],
    relationName: "notificationRecipient",
  }),
  actor: one(profiles, {
    fields: [notifications.actorId],
    references: [profiles.id],
    relationName: "notificationActor",
  }),
}));

export const filesRelations = relations(files, ({ many, one }) => ({
  owner: one(profiles, { fields: [files.userId], references: [profiles.id] }),
  parent: one(files, {
    fields: [files.parentId, files.userId],
    references: [files.id, files.userId],
    relationName: "driveTree",
  }),
  children: many(files, { relationName: "driveTree" }),
  attachmentLinks: many(messageAttachments),
  embeddings: many(privateFileEmbeddings),
}));

export const uploadReservationsRelations = relations(
  uploadReservations,
  ({ one }) => ({
    owner: one(profiles, {
      fields: [uploadReservations.userId],
      references: [profiles.id],
    }),
  }),
);

export const publicMediaRelations = relations(
  publicMedia,
  ({ many, one }) => ({
    owner: one(profiles, {
      fields: [publicMedia.userId],
      references: [profiles.id],
    }),

    questionImages: many(questionImages),

    postImages: many(postImages),

    answerImages: many(answerImages),
  })
);

export const questionImagesRelations = relations(questionImages, ({ one }) => ({
  question: one(questions, {
    fields: [questionImages.questionId, questionImages.userId],
    references: [questions.id, questions.authorId],
  }),
  media: one(publicMedia, {
    fields: [questionImages.mediaId, questionImages.userId],
    references: [publicMedia.id, publicMedia.userId],
  }),
}));

export const postImagesRelations = relations(postImages, ({ one }) => ({
  post: one(posts, {
    fields: [postImages.postId, postImages.userId],
    references: [posts.id, posts.authorId],
  }),
  media: one(publicMedia, {
    fields: [postImages.mediaId, postImages.userId],
    references: [publicMedia.id, publicMedia.userId],
  }),
}));

export const subscriptionsRelations = relations(
  subscriptions,
  ({ many, one }) => ({
    user: one(profiles, {
      fields: [subscriptions.userId],
      references: [profiles.id],
    }),
    planConfig: one(plans, {
      fields: [subscriptions.plan],
      references: [plans.code],
    }),
    payments: many(payments),
  }),
);

export const plansRelations = relations(plans, ({ many }) => ({
  subscriptions: many(subscriptions),
}));

export const paymentsRelations = relations(payments, ({ one }) => ({
  subscription: one(subscriptions, {
    fields: [payments.subscriptionId],
    references: [subscriptions.id],
  }),
}));

export const usageCountersRelations = relations(usageCounters, ({ one }) => ({
  user: one(profiles, {
    fields: [usageCounters.userId],
    references: [profiles.id],
  }),
}));

export const conversationsRelations = relations(
  conversations,
  ({ many, one }) => ({
    owner: one(profiles, {
      fields: [conversations.userId],
      references: [profiles.id],
    }),
    messages: many(messages),
  }),
);

export const messagesRelations = relations(messages, ({ many, one }) => ({
  conversation: one(conversations, {
    fields: [messages.conversationId, messages.userId],
    references: [conversations.id, conversations.userId],
  }),
  attachments: many(messageAttachments),
}));

export const messageAttachmentsRelations = relations(
  messageAttachments,
  ({ one }) => ({
    message: one(messages, {
      fields: [messageAttachments.messageId, messageAttachments.userId],
      references: [messages.id, messages.userId],
    }),
    file: one(files, {
      fields: [messageAttachments.fileId, messageAttachments.userId],
      references: [files.id, files.userId],
    }),
  }),
);

export const playgroundsRelations = relations(playgrounds, ({ many, one }) => ({
  owner: one(profiles, {
    fields: [playgrounds.userId],
    references: [profiles.id],
  }),
  runs: many(sandboxRuns),
}));

export const sandboxRunsRelations = relations(sandboxRuns, ({ one }) => ({
  playground: one(playgrounds, {
    fields: [sandboxRuns.playgroundId, sandboxRuns.userId],
    references: [playgrounds.id, playgrounds.userId],
  }),
  owner: one(profiles, {
    fields: [sandboxRuns.userId],
    references: [profiles.id],
  }),
}));

export const communityEmbeddingsRelations = relations(
  communityEmbeddings,
  ({ one }) => ({
    question: one(questions, {
      fields: [communityEmbeddings.questionId],
      references: [questions.id],
    }),
    answer: one(answers, {
      fields: [communityEmbeddings.answerId],
      references: [answers.id],
    }),
    post: one(posts, {
      fields: [communityEmbeddings.postId],
      references: [posts.id],
    }),
  }),
);

export const websiteEmbeddingsRelations = relations(
  websiteEmbeddings,
  ({ one }) => ({
    document: one(websiteDocuments, {
      fields: [websiteEmbeddings.documentId],
      references: [websiteDocuments.id],
    }),
  }),
);

export const websiteDocumentsRelations = relations(
  websiteDocuments,
  ({ many }) => ({
    embeddings: many(websiteEmbeddings),
  }),
);

export const privateFileEmbeddingsRelations = relations(
  privateFileEmbeddings,
  ({ one }) => ({
    file: one(files, {
      fields: [privateFileEmbeddings.fileId, privateFileEmbeddings.userId],
      references: [files.id, files.userId],
    }),
  }),
);
