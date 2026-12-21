// Proposed API response contracts, not database row types.
// Dates are ISO strings; IDs are strings. Adapt these to your actual routes.
import type {
  PostCategory,
  ContentType,
} from "./content";

export type Id = string;
export interface Page<T> {
  items: T[];
  nextCursor: string | null;
}
export interface Pagination {
  cursor?: string;
  limit?: number;
}

export type Plan = "standard" | "premium";

export interface Profile {
  id: Id;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  bio: string | null;
  linkedinUrl: string | null;
  websiteUrl: string | null;
  twitterUrl: string | null;
  tags: string[];
  followerCount: number;
  followingCount: number;
  viewerFollowing: boolean;
}

export interface UpdateProfileInput {
  displayName?: string;
  bio?: string;
  tags?: string[];
  avatarUrl?: string | null;
  linkedinUrl?: string | null;
  websiteUrl?: string | null;
  twitterUrl?: string | null;
}

export interface ProfileFilters extends Pagination {
  q?: string;
  tag?: string;
}

export interface Tag {
  id: Id;
  name: string;
}

export interface TagFilters extends Pagination {
  q?: string;
}

export interface FollowResult {
  following: boolean;
}

export interface Question {
  id: Id;
  authorId: Id;
  title: string;
  description: string;
  tags: string[];
  imageUrls: string[];
  votes: number;
  views: number;
  answerCount: number;
  viewerVote: -1 | 0 | 1;
  bookmarked: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface QuestionInput {
  title: string;
  description: string;
  tags: string[];
  imageIds?: Id[];
}

export interface QuestionFilters extends Pagination {
  tag?: string;
  authorId?: Id;
  sort?: "newest" | "popular" | "unanswered";
}

export interface Post {
  id: Id;
  authorId: Id;
  title: string;
  content: string;
  category: PostCategory;
  tags: string[];
  imageUrls: string[];
  likeCount: number;
  commentCount: number;
  liked: boolean;
  bookmarked: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PostInput {
  title: string;
  content: string;
  category: PostCategory;
  tags: string[];
  imageIds?: Id[];
}

export type ContentTarget = { targetType: "question" | "post"; targetId: Id };

export interface Answer {
  id: Id;
  questionId: Id;
  authorId: Id;
  content: string;

  imageIds: Id[];
  imageUrls: string[];

  accepted: boolean;
  votes: number;

  createdAt: string;
  updatedAt: string;
}

export interface AnswerInput {
  questionId: Id;
  content: string;
  imageIds?: Id[];
}

export interface UpdateAnswerInput {
  content?: string;
  imageIds?: Id[];
}

export interface Comment {
  id: Id;

  authorId: Id;

  targetId: Id;

  targetType: "post" | "question" | "answer";

  parentCommentId: Id | null;

  content: string;

  replyCount: number;

  createdAt: string;

  updatedAt: string;
}

export interface CommentTarget {
  targetType: Comment["targetType"];

  targetId: Id;
}

export interface CommentInput extends CommentTarget {
  content: string;

  parentCommentId?: Id | null;
}

export interface UpdateCommentInput {
  content: string;
}

export interface CommentFilters extends Pagination {
  parentCommentId?: Id;
}

export interface VoteResult {
  votes: number;
  viewerVote: -1 | 0 | 1;
}

export interface Bookmark extends ContentTarget {
  id: Id;
  createdAt: string;
}

export interface FeedItem {
  id: Id;
  targetType: "question" | "post";
  targetId: Id;
  contentType: ContentType;
  createdAt: string;
}

export interface FeedFilters extends Pagination {
  contentType?: ContentType;
}

export interface Notification {
  id: Id;
  message: string;
  read: boolean;
  createdAt: string;
}

export interface SearchParams extends Pagination {
  q: string;
  mode: "keyword" | "semantic" | "hybrid";
  tag?: string;
  contentType?: ContentType;
}

export interface SearchResult extends ContentTarget {
  title: string;
  excerpt: string;
  tags: string[];
  contentType: ContentType;
}

export interface DriveItem {
  id: Id;
  parentId: Id | null;
  name: string;
  type: "file" | "folder";
  mimeType: string | null;
  size: number;
  isStarred: boolean;
  isTrash: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DriveFilters extends Pagination {
  parentId?: Id | null;
  type?: "file" | "folder";
  view?: "all" | "starred" | "trash";
  sortBy?: "name" | "size" | "createdAt" | "updatedAt";
  sortOrder?: "asc" | "desc";
}

export interface StorageUsage {
  usedBytes: number;
  quotaBytes: number;
}

export interface SignedFileUrl {
  url: string;
  expiresAt: string;
}

export interface Subscription {
  plan: Plan;
  status: "active" | "pending" | "cancelled" | "expired";
  expiresAt: string | null;
}

export interface Payment {
  id: Id;
  amountPaise: number;
  status: string;
  createdAt: string;
}

export interface CheckoutData {
  subscriptionId: string;
  keyId: string;
}

export interface Attachment {
  id: Id;
  name: string;
  type: "file" | "folder";
}

export interface Citation {
  title: string;
  url: string;
  kind: "community" | "website" | "web" | "file";
}

export interface CodeArtifact {
  language: string;
  files: Record<string, string>;
  entryFile: string;
}

export interface Conversation {
  id: Id;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface Message {
  id: Id;
  role: "user" | "assistant";
  content: string;
  citations?: Citation[];
  artifact?: CodeArtifact;
  createdAt: string;
}

export interface AIRequest {
  conversationId: Id;
  prompt: string;
  attachmentIds: Id[];
}

export interface AIResult {
  message: Message;
}

export interface SupportResult {
  content: string;
  citations: Citation[];
}

export interface SupportRequest {
  prompt: string;
  history: { role: "user" | "assistant"; content: string }[];
}

export interface Playground {
  id: Id;
  title: string;
  artifact: CodeArtifact;
  updatedAt: string;
}

export interface ExecutionResult {
  stdout: string;
  stderr: string;
  exitCode: number;
}

export interface Usage {
  aiRequestsUsed: number;
  aiRequestsLimit: number;
  semanticSearchesUsed: number;
  semanticSearchesLimit: number;
}
