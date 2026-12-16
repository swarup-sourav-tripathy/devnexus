CREATE TYPE "public"."post_category" AS ENUM(
    'discussion',
    'suggestion'
);
--> statement-breakpoint

CREATE TABLE "answer_images" (
    "answer_id" uuid NOT NULL,
    "media_id" uuid NOT NULL,
    "user_id" uuid NOT NULL,
    "position" integer NOT NULL,

    CONSTRAINT "answer_images_answer_id_media_id_pk"
        PRIMARY KEY("answer_id", "media_id"),

    CONSTRAINT "answer_images_position_uq"
        UNIQUE("answer_id", "position"),

    CONSTRAINT "answer_images_position_ck"
        CHECK ("position" BETWEEN 0 AND 9)
);
--> statement-breakpoint

ALTER TABLE "answer_images"
ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint

ALTER TABLE "comments"
DROP CONSTRAINT "comments_one_target_ck";
--> statement-breakpoint

DROP INDEX "posts_fts_idx";
--> statement-breakpoint

ALTER TABLE "posts"
ADD COLUMN "category" "post_category"
DEFAULT 'discussion' NOT NULL;
--> statement-breakpoint

ALTER TABLE "comments"
ADD COLUMN "parent_comment_id" uuid;
--> statement-breakpoint


-- Create unique constraints BEFORE foreign keys.

ALTER TABLE "answers"
ADD CONSTRAINT "answers_id_author_uq"
UNIQUE("id", "author_id");
--> statement-breakpoint

ALTER TABLE "comments"
ADD CONSTRAINT "comments_id_question_uq"
UNIQUE("id", "question_id");
--> statement-breakpoint

ALTER TABLE "comments"
ADD CONSTRAINT "comments_id_answer_uq"
UNIQUE("id", "answer_id");
--> statement-breakpoint

ALTER TABLE "comments"
ADD CONSTRAINT "comments_id_post_uq"
UNIQUE("id", "post_id");
--> statement-breakpoint


-- Create answer image foreign keys.

ALTER TABLE "answer_images"
ADD CONSTRAINT "answer_images_answer_owner_fk"
FOREIGN KEY ("answer_id", "user_id")
REFERENCES "public"."answers"("id", "author_id")
ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint

ALTER TABLE "answer_images"
ADD CONSTRAINT "answer_images_media_owner_fk"
FOREIGN KEY ("media_id", "user_id")
REFERENCES "public"."public_media"("id", "user_id")
ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint


-- Create nested comment foreign keys.

ALTER TABLE "comments"
ADD CONSTRAINT "comments_parent_question_fk"
FOREIGN KEY ("parent_comment_id", "question_id")
REFERENCES "public"."comments"("id", "question_id")
ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint

ALTER TABLE "comments"
ADD CONSTRAINT "comments_parent_answer_fk"
FOREIGN KEY ("parent_comment_id", "answer_id")
REFERENCES "public"."comments"("id", "answer_id")
ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint

ALTER TABLE "comments"
ADD CONSTRAINT "comments_parent_post_fk"
FOREIGN KEY ("parent_comment_id", "post_id")
REFERENCES "public"."comments"("id", "post_id")
ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint


-- Create indexes.

CREATE INDEX "answer_images_media_idx"
ON "answer_images"
USING btree ("media_id", "user_id");
--> statement-breakpoint

CREATE INDEX "posts_category_created_idx"
ON "posts"
USING btree ("category", "created_at", "id");
--> statement-breakpoint

CREATE INDEX "comments_parent_created_idx"
ON "comments"
USING btree ("parent_comment_id", "created_at", "id");
--> statement-breakpoint

CREATE INDEX "posts_fts_idx"
ON "posts"
USING gin (
    to_tsvector(
        'simple'::regconfig,
        "title" || ' ' || "content"
    )
);
--> statement-breakpoint


-- Add comment validation constraints.

ALTER TABLE "comments"
ADD CONSTRAINT "comments_no_self_parent_ck"
CHECK (
    "parent_comment_id" IS NULL
    OR "parent_comment_id" <> "id"
);
--> statement-breakpoint

ALTER TABLE "comments"
ADD CONSTRAINT "comments_one_target_ck"
CHECK (
    num_nonnulls(
        "question_id",
        "answer_id",
        "post_id"
    ) = 1
);
--> statement-breakpoint


-- Restrict direct browser access.

REVOKE ALL PRIVILEGES
ON TABLE public.answer_images
FROM PUBLIC, anon, authenticated;