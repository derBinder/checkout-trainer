ALTER TABLE "user" ADD COLUMN "extra_review_day" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "extra_review_count" integer DEFAULT 0 NOT NULL;