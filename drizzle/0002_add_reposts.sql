CREATE TABLE "reposts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"question_id" uuid,
	"post_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reposts_one_target_ck" CHECK (num_nonnulls(
        "reposts"."question_id",
        "reposts"."post_id"
      ) = 1)
);
--> statement-breakpoint
ALTER TABLE "reposts" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "reposts" ADD CONSTRAINT "reposts_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reposts" ADD CONSTRAINT "reposts_question_id_questions_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."questions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reposts" ADD CONSTRAINT "reposts_post_id_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "reposts_user_question_uq" ON "reposts" USING btree ("user_id","question_id") WHERE "reposts"."question_id" IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "reposts_user_post_uq" ON "reposts" USING btree ("user_id","post_id") WHERE "reposts"."post_id" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "reposts_user_created_idx" ON "reposts" USING btree ("user_id","created_at","id");--> statement-breakpoint
CREATE INDEX "reposts_question_idx" ON "reposts" USING btree ("question_id","created_at");--> statement-breakpoint
CREATE INDEX "reposts_post_idx" ON "reposts" USING btree ("post_id","created_at");
--> statement-breakpoint
REVOKE ALL PRIVILEGES ON TABLE public.reposts
FROM PUBLIC, anon, authenticated;