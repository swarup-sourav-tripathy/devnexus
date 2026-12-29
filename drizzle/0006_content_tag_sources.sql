ALTER TABLE "question_tags" ADD COLUMN "manual" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "post_tags" ADD COLUMN "manual" boolean DEFAULT true NOT NULL;