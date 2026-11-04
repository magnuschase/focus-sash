ALTER TABLE "archetypes" DROP CONSTRAINT "archetypes_tag_threshold_positive";--> statement-breakpoint
ALTER TABLE "archetypes" ALTER COLUMN "tag_threshold" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "archetypes" ADD CONSTRAINT "archetypes_tag_threshold_positive" CHECK ("archetypes"."tag_threshold" is null or "archetypes"."tag_threshold" > 0);