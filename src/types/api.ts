// Proposed API response contracts, not database row types.
// Dates are ISO strings; IDs are strings. Adapt these to your actual routes.
import type {
  PostCategory,
  ContentType,
} from "./content";
import type {
  RichTextDocument,
} from "@/lib/rich-text";
import type { HashtagPart } from "@/lib/hashtags";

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

export type DeveloperRecommendationMode =
  | "for-you"
  | "top-contributors";

export type DeveloperDiscoveryMode =
  | DeveloperRecommendationMode
  | "all";

export interface DeveloperRecommendation {
  profile: Profile;

  score: number;

  contributionPoints: number;

  sharedInterestCount: number;

  interactionPoints: number;

  mutualConnectionCount: number;

  streamSuggested: boolean;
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
  contentType: "doubt";
  authorId: Id;
  title: string;
  description: string;
  descriptionDocument?: RichTextDocument | null;
  tags: string[];
  manualTags?: string[];
  hashtagPreview?: HashtagPart[];
  imageUrls: string[];
  imageIds: Id[];
  votes: number;
  views: number;
  answerCount: number;
  commentCount: number;
  acceptedAnswerId: Id | null;
  viewerVote: -1 | 0 | 1;
  bookmarked: boolean;
  repostCount: number;
  reposted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface QuestionInput {
  title: string;
  description: string;
  descriptionDocument?: RichTextDocument;
  tags: string[];
  imageIds?: Id[];
}

export interface QuestionFilters extends Pagination {
  tag?: string;
  authorId?: Id;
  sort?: "newest" | "popular" | "unanswered";
}

export interface ContentViewResult {
  views: number;
}

export type QuestionViewResult = ContentViewResult;

export interface Post {
  id: Id;
  category: PostCategory;
  contentType: PostCategory;
  authorId: Id;
  title: string;
  content: string;
  contentDocument?: RichTextDocument | null;
  views: number;
  tags: string[];
  manualTags?: string[];
  hashtagPreview?: HashtagPart[];
  imageIds: Id[];
  imageUrls: string[];
  likeCount: number;
  commentCount: number;
  liked: boolean;
  bookmarked: boolean;
  repostCount: number;
  reposted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PostInput {
  title: string;
  content: string;
  contentDocument?: RichTextDocument;
  category: PostCategory;
  tags: string[];
  imageIds?: Id[];
}

export interface PostFilters extends Pagination {
  authorId?: Id;
  tag?: string;
  category?: PostCategory;
  sort?: "newest" | "popular";
}

export type ContentTarget = { targetType: "question" | "post"; targetId: Id };

export interface Answer {
  id: Id;
  questionId: Id;
  authorId: Id;
  author: FeedAuthor;
  content: string;
  contentDocument: RichTextDocument | null;

  imageIds: Id[];
  imageUrls: string[];

  accepted: boolean;
  acceptedAt: string | null;
  votes: number;
  viewerVote: -1 | 0 | 1;
  commentCount: number;

  createdAt: string;
  updatedAt: string;
}

export interface AnswerInput {
  content: string;
  contentDocument?: RichTextDocument;
  imageIds?: Id[];
}

export interface UpdateAnswerInput {
  content?: string;
  contentDocument?: RichTextDocument;
  imageIds?: Id[];
}

export type CommentPinSlot =
  | "author"
  | "community";

export interface CommentPinInput {
  pinned: boolean;
}

export interface CommentVoteInput {
  vote: 0 | 1;
}

export interface Comment {
  id: Id;

  authorId: Id;
  author: FeedAuthor;

  targetId: Id;

  targetType: "question" | "answer" | "post";

  parentCommentId: Id | null;

  content: string;

  replyCount: number;

  votes: number;
  viewerVote: 0 | 1;

  pinSlot: CommentPinSlot | null;
  pinnedAt: string | null;

  createdAt: string;

  updatedAt: string;
}

export interface CommentTarget {
  targetType: Comment["targetType"];

  targetId: Id;

  parentCommentId?: Id | null;
}

export interface CommentInput extends CommentTarget {
  content: string;

  parentCommentId?: Id | null;
}

export interface CommentFilters extends Pagination {
  parentCommentId?: Id | null;
}

export interface VoteResult {
  votes: number;
  viewerVote: -1 | 0 | 1;
}

export interface Bookmark extends ContentTarget {
  id: Id;
  authorId: Id;
  author: FeedAuthor;
  title: string;
  excerpt: string;
  contentType: ContentType;
  createdAt: string;
}

export type BookmarkSort = "newest" | "oldest";

export interface BookmarkFilters extends Pagination {
  contentType?: ContentType | "all";
  q?: string;
  sort?: BookmarkSort;
}

export interface BookmarkInput extends ContentTarget {
  bookmarked: boolean;
}

export interface BookmarkResult {
  bookmarked: boolean;
}

export interface RepostInput {
  reposted: boolean;
}

export interface RepostResult {
  reposted: boolean;
  repostCount: number;
}

export type FeedScope =
  | "personalized"
  | "discover";

export type FeedContentType =
  | ContentType
  | "all";

export type FeedAuthor = Pick<
  Profile,
  "id" | "username" | "displayName" | "avatarUrl"
>;

export interface FeedRepost {
  id: Id;
  user: FeedAuthor;
  createdAt: string;
}

interface BaseFeedItem {
  id: Id;
  targetId: Id;
  createdAt: string;
  author: FeedAuthor;
  repost: FeedRepost | null;
}

export type FeedItem =
  | (
      BaseFeedItem & {
        targetType: "question";
        contentType: "doubt";
        data: Question;
      }
    )
  | (
      BaseFeedItem & {
        targetType: "post";
        contentType: PostCategory;
        data: Post;
      }
    );

export interface FeedFilters extends Pagination {
  contentType?: FeedContentType;
  scope?: FeedScope;
}

export interface NotificationActor {
  id: Id;
  username: string;
  displayName: string;
  avatarUrl: string | null;
}

export interface Notification {
  id: Id;
  actorId: Id | null;
  actor: NotificationActor | null;
  kind: string;
  message: string;
  link: string | null;
  read: boolean;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationFilters extends Pagination {
  status?: "all" | "unread" | "read";
}

export interface NotificationUnreadCount {
  unreadCount: number;
}

export interface SearchParams extends Pagination {
  q: string;
  mode: "keyword" | "semantic" | "hybrid";
  tag?: string;
  contentType?: ContentType | "all";
}

export interface SearchResult extends ContentTarget {
  contentType: ContentType;
  authorId: Id;
  title: string;
  excerpt: string;
  tags: string[];
  matchedAnswerId: Id | null;
  score: number;
  bookmarked: boolean;
  createdAt: string;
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

export interface ContributionActivity {
  date: string;

  published: number;
  answers: number;
  comments: number;
}

export interface MyContentAnalytics {
  summary: {
    doubts: number;
    discussions: number;
    suggestions: number;

    answers: number;
    acceptedAnswers: number;
    comments: number;

    views: number;

    likesReceived: number;
    upvotesReceived: number;
    commentsReceived: number;
    repostsReceived: number;
  };

  activity: ContributionActivity[];
}
