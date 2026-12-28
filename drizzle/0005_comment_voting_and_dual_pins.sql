CREATE TABLE "comment_votes" (
	"comment_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "comment_votes_comment_id_user_id_pk" PRIMARY KEY("comment_id","user_id")
);
--> statement-breakpoint
ALTER TABLE "comment_votes" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "comments" ADD COLUMN "pin_slot" text;--> statement-breakpoint
ALTER TABLE "comments" ADD COLUMN "pinned_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "comment_votes" ADD CONSTRAINT "comment_votes_comment_id_comments_id_fk" FOREIGN KEY ("comment_id") REFERENCES "public"."comments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comment_votes" ADD CONSTRAINT "comment_votes_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "comment_votes_user_idx" ON "comment_votes" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "comments_question_pin_slot_uq" ON "comments" USING btree ("question_id","pin_slot") WHERE 
        "comments"."question_id" IS NOT NULL
        AND "comments"."pin_slot" IS NOT NULL
      ;--> statement-breakpoint
CREATE UNIQUE INDEX "comments_answer_pin_slot_uq" ON "comments" USING btree ("answer_id","pin_slot") WHERE 
        "comments"."answer_id" IS NOT NULL
        AND "comments"."pin_slot" IS NOT NULL
      ;--> statement-breakpoint
CREATE UNIQUE INDEX "comments_post_pin_slot_uq" ON "comments" USING btree ("post_id","pin_slot") WHERE 
        "comments"."post_id" IS NOT NULL
        AND "comments"."pin_slot" IS NOT NULL
      ;--> statement-breakpoint
ALTER TABLE "comments" ADD CONSTRAINT "comments_pin_state_ck" CHECK (
        (
          "comments"."pin_slot" IS NULL
          AND "comments"."pinned_at" IS NULL
        )
        OR (
          "comments"."pin_slot" IS NOT NULL
          AND "comments"."pin_slot" IN ('author', 'community')
          AND "comments"."pinned_at" IS NOT NULL
          AND "comments"."parent_comment_id" IS NULL
        )
      );
--> statement-breakpoint
REVOKE ALL PRIVILEGES ON TABLE public.comment_votes
FROM PUBLIC, anon, authenticated;
