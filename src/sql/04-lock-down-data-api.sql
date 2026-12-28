-- For this architecture all CRUD is server-side through Drizzle.
-- Run after migration on Supabase; no unrelated tables are affected.
REVOKE ALL PRIVILEGES ON TABLE
  public."answer_votes",
  public."answers",
  public."bookmarks",
  public."comments",
  public."comment_votes",
  public."content_views",
  public."community_embeddings",
  public."conversations",
  public."files",
  public."follows",
  public."message_attachments",
  public."messages",
  public."notifications",
  public."outbox_jobs",
  public."payments",
  public."plans",
  public."playgrounds",
  public."post_images",
  public."post_likes",
  public."post_tags",
  public."posts",
  public."private_file_embeddings",
  public."profile_tags",
  public."profiles",
  public."public_media",
  public."question_images",
  public."question_tags",
  public."question_votes",
  public."questions",
  public."sandbox_runs",
  public."subscriptions",
  public."tags",
  public."upload_reservations",
  public."usage_counters",
  public."webhook_events",
  public."website_documents",
  public."website_embeddings"
FROM PUBLIC, anon, authenticated;

REVOKE ALL PRIVILEGES
ON TABLE public.answer_images
FROM PUBLIC, anon, authenticated;
