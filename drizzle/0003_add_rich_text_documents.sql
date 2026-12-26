ALTER TABLE "questions" ADD COLUMN "description_document" jsonb;--> statement-breakpoint
ALTER TABLE "posts" ADD COLUMN "content_document" jsonb;--> statement-breakpoint
ALTER TABLE "answers" ADD COLUMN "content_document" jsonb;--> statement-breakpoint
ALTER TABLE "questions" ADD CONSTRAINT "questions_description_document_ck" CHECK (
        "questions"."description_document" IS NULL
        OR (
          jsonb_typeof("questions"."description_document") = 'object'
          AND ("questions"."description_document"->>'type')
            IS NOT DISTINCT FROM 'doc'
        )
      );--> statement-breakpoint
ALTER TABLE "posts" ADD CONSTRAINT "posts_content_document_ck" CHECK (
        "posts"."content_document" IS NULL
        OR (
          jsonb_typeof("posts"."content_document") = 'object'
          AND ("posts"."content_document"->>'type')
            IS NOT DISTINCT FROM 'doc'
        )
      );--> statement-breakpoint
ALTER TABLE "answers" ADD CONSTRAINT "answers_content_document_ck" CHECK (
        "answers"."content_document" IS NULL
        OR (
          jsonb_typeof("answers"."content_document") = 'object'
          AND ("answers"."content_document"->>'type')
            IS NOT DISTINCT FROM 'doc'
        )
      );