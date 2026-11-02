ALTER TABLE "formats" DROP CONSTRAINT "formats_best_of_check";--> statement-breakpoint
ALTER TABLE "formats" ADD COLUMN "showdown_ids" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
-- Best-of belongs to a match, not to a format: Reg M-C's Bo1 and Bo3 ladders become one format.
UPDATE "formats" SET "showdown_ids" = ARRAY["id"];--> statement-breakpoint
UPDATE "formats"
SET "showdown_ids" = ARRAY['gen9championsvgc2026regmc', 'gen9championsvgc2026regmcbo3']
WHERE "id" = 'gen9championsvgc2026regmc';--> statement-breakpoint
UPDATE "teams" SET "format_id" = 'gen9championsvgc2026regmc' WHERE "format_id" = 'gen9championsvgc2026regmcbo3';--> statement-breakpoint
DELETE FROM "formats" WHERE "id" = 'gen9championsvgc2026regmcbo3';--> statement-breakpoint
ALTER TABLE "formats" DROP COLUMN "best_of";
