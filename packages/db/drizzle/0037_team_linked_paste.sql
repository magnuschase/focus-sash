ALTER TABLE "teams" ADD COLUMN "linked_paste_text" text;--> statement-breakpoint
-- Until now a team's paste could not change, so a linked team still has the paste it was imported from.
UPDATE "teams" SET "linked_paste_text" = "paste_text" WHERE "paste_url" IS NOT NULL;
