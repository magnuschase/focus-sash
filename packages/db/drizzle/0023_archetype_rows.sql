CREATE TABLE "archetype_groups" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"archetype_id" uuid NOT NULL,
	"position" smallint NOT NULL,
	"weight" smallint NOT NULL,
	"required" boolean DEFAULT false NOT NULL,
	CONSTRAINT "archetype_groups_archetype_position_unique" UNIQUE("archetype_id","position"),
	CONSTRAINT "archetype_groups_id_archetype_unique" UNIQUE("id","archetype_id"),
	CONSTRAINT "archetype_groups_weight_range" CHECK ("archetype_groups"."weight" between 1 and 10),
	CONSTRAINT "archetype_groups_position" CHECK ("archetype_groups"."position" >= 0)
);
--> statement-breakpoint
ALTER TABLE "archetype_species" DROP CONSTRAINT "archetype_species_weight_range";--> statement-breakpoint
ALTER TABLE "archetype_species" ADD COLUMN "group_id" uuid;--> statement-breakpoint
-- Every Pokémon becomes a row of its own with its weight, so every archetype scores as before.
WITH "rows" AS (
	SELECT "archetype_id", "species_id", "weight", gen_random_uuid() AS "group_id",
		row_number() OVER (PARTITION BY "archetype_id" ORDER BY "weight" DESC, "species_id") - 1 AS "position"
	FROM "archetype_species"
), "groups" AS (
	INSERT INTO "archetype_groups" ("id", "archetype_id", "position", "weight")
	SELECT "group_id", "archetype_id", "position", "weight" FROM "rows"
)
UPDATE "archetype_species" SET "group_id" = "rows"."group_id"
FROM "rows"
WHERE "rows"."archetype_id" = "archetype_species"."archetype_id"
	AND "rows"."species_id" = "archetype_species"."species_id";--> statement-breakpoint
ALTER TABLE "archetype_species" ALTER COLUMN "group_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "archetype_groups" ADD CONSTRAINT "archetype_groups_archetype_id_archetypes_id_fk" FOREIGN KEY ("archetype_id") REFERENCES "public"."archetypes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "archetype_species" ADD CONSTRAINT "archetype_species_group_fk" FOREIGN KEY ("group_id","archetype_id") REFERENCES "public"."archetype_groups"("id","archetype_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "archetype_species_group_id_index" ON "archetype_species" USING btree ("group_id");--> statement-breakpoint
ALTER TABLE "archetype_species" DROP COLUMN "weight";