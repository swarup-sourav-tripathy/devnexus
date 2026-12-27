CREATE TABLE "content_views" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"viewer_id" uuid NOT NULL,
	"question_id" uuid,
	"post_id" uuid,
	"last_counted_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "content_views_question_viewer_uq" UNIQUE("question_id","viewer_id"),
	CONSTRAINT "content_views_post_viewer_uq" UNIQUE("post_id","viewer_id"),
	CONSTRAINT "content_views_target_ck" CHECK (
        num_nonnulls(
          "content_views"."question_id",
          "content_views"."post_id"
        ) = 1
      )
);
--> statement-breakpoint
ALTER TABLE "content_views" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "posts" ADD COLUMN "views" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "content_views" ADD CONSTRAINT "content_views_viewer_id_profiles_id_fk" FOREIGN KEY ("viewer_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_views" ADD CONSTRAINT "content_views_question_id_questions_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."questions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_views" ADD CONSTRAINT "content_views_post_id_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "content_views_viewer_idx" ON "content_views" USING btree ("viewer_id");--> statement-breakpoint
ALTER TABLE "posts" ADD CONSTRAINT "posts_views_ck" CHECK ("posts"."views" >= 0);--> statement-breakpoint
REVOKE ALL PRIVILEGES ON TABLE public.content_views
FROM PUBLIC, anon, authenticated;
