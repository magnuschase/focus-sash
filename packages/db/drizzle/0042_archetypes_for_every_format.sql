CREATE TABLE "archetype_formats" (
	"archetype_id" uuid NOT NULL,
	"format_id" text NOT NULL,
	CONSTRAINT "archetype_formats_archetype_id_format_id_pk" PRIMARY KEY("archetype_id","format_id")
);
--> statement-breakpoint
ALTER TABLE "archetype_formats" ADD CONSTRAINT "archetype_formats_archetype_id_archetypes_id_fk" FOREIGN KEY ("archetype_id") REFERENCES "public"."archetypes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "archetype_formats" ADD CONSTRAINT "archetype_formats_format_id_formats_id_fk" FOREIGN KEY ("format_id") REFERENCES "public"."formats"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "archetype_formats_format_id_index" ON "archetype_formats" USING btree ("format_id");--> statement-breakpoint
-- Every archetype was of one format, so an owner could have the same name once per format. From here
-- on each applies to every format, and same-named ones become one ("kept_id") when they tag the same
-- teams by themselves, or only one of them does and the others are tags given by hand. Kept is the one
-- with Pokémon, then the one used most. Descriptions are joined, so together they have to fit in one.
CREATE TEMPORARY TABLE "archetype_merges" ON COMMIT DROP AS
WITH "rules" AS (
	SELECT "archetypes"."id", coalesce("archetypes"."user_id", '') AS "owner", lower("archetypes"."name") AS "name",
		"archetypes"."color", "archetypes"."description", "archetypes"."created_at",
		-- The threshold and the rows, whatever their order; null for a tag given by hand.
		"archetypes"."tag_threshold" || ':' || (
			SELECT string_agg("rows"."row", '|' ORDER BY "rows"."row")
			FROM (
				SELECT "archetype_groups"."weight" || CASE WHEN "archetype_groups"."required" THEN '!' ELSE '' END || ' '
					|| string_agg("archetype_species"."species_id", ',' ORDER BY "archetype_species"."species_id") AS "row"
				FROM "archetype_groups"
				INNER JOIN "archetype_species" ON "archetype_species"."group_id" = "archetype_groups"."id"
				WHERE "archetype_groups"."archetype_id" = "archetypes"."id"
				GROUP BY "archetype_groups"."id"
			) AS "rows"
		) AS "rule",
		(SELECT count(*) FROM "match_archetypes" WHERE "match_archetypes"."archetype_id" = "archetypes"."id")
			+ (SELECT count(*) FROM "planned_opponent_archetypes" WHERE "planned_opponent_archetypes"."archetype_id" = "archetypes"."id") AS "uses"
	FROM "archetypes"
), "mergeable" AS (
	SELECT "owner", "name"
	FROM "rules"
	GROUP BY "owner", "name"
	HAVING count(*) > 1
		AND count(DISTINCT "rule") <= 1
		AND coalesce(char_length(string_agg(DISTINCT "description", E'\n\n') FILTER (WHERE "description" <> '')), 0) <= 500
)
SELECT "rules"."id" AS "archetype_id", first_value("rules"."id") OVER "same_name" AS "kept_id",
	row_number() OVER "same_name" AS "rank", "rules"."uses", "rules"."color", "rules"."description"
FROM "rules"
INNER JOIN "mergeable" ON "mergeable"."owner" = "rules"."owner" AND "mergeable"."name" = "rules"."name"
WINDOW "same_name" AS (
	PARTITION BY "rules"."owner", "rules"."name"
	ORDER BY "rules"."rule" IS NULL, "rules"."uses" DESC, "rules"."created_at", "rules"."id"
);--> statement-breakpoint
-- Same-named archetypes that tag different teams stay as they are: each restricted to its format.
INSERT INTO "archetype_formats" ("archetype_id", "format_id")
SELECT "archetypes"."id", "archetypes"."format_id"
FROM "archetypes"
WHERE "archetypes"."id" NOT IN (SELECT "archetype_id" FROM "archetype_merges")
	AND EXISTS (
		SELECT 1 FROM "archetypes" AS "other"
		WHERE "other"."id" <> "archetypes"."id"
			AND coalesce("other"."user_id", '') = coalesce("archetypes"."user_id", '')
			AND lower("other"."name") = lower("archetypes"."name")
	);--> statement-breakpoint
-- The tags of the others go to the kept one. A match has tags of its own format's archetypes only;
-- should it have two of these anyway, the user's tag wins, and one shown wins over one taken off.
INSERT INTO "match_archetypes" ("match_id", "archetype_id", "assigned_by", "score", "hidden", "created_at")
SELECT DISTINCT ON ("match_archetypes"."match_id", "archetype_merges"."kept_id")
	"match_archetypes"."match_id", "archetype_merges"."kept_id", "match_archetypes"."assigned_by",
	"match_archetypes"."score", "match_archetypes"."hidden", "match_archetypes"."created_at"
FROM "match_archetypes"
INNER JOIN "archetype_merges" ON "archetype_merges"."archetype_id" = "match_archetypes"."archetype_id"
WHERE "archetype_merges"."archetype_id" <> "archetype_merges"."kept_id"
ORDER BY "match_archetypes"."match_id", "archetype_merges"."kept_id",
	"match_archetypes"."assigned_by" = 'USER' DESC, "match_archetypes"."hidden", "match_archetypes"."created_at"
ON CONFLICT ("match_id", "archetype_id") DO UPDATE SET
	"assigned_by" = excluded."assigned_by",
	"score" = coalesce(excluded."score", "match_archetypes"."score"),
	"hidden" = excluded."hidden"
WHERE excluded."assigned_by" = 'USER'
	AND ("match_archetypes"."assigned_by" = 'AUTO' OR ("match_archetypes"."hidden" AND NOT excluded."hidden"));--> statement-breakpoint
-- A team can change its format, so its planned opponents may have tags of both.
INSERT INTO "planned_opponent_archetypes" ("planned_opponent_id", "archetype_id", "hidden", "created_at")
SELECT "planned_opponent_archetypes"."planned_opponent_id", "archetype_merges"."kept_id",
	bool_and("planned_opponent_archetypes"."hidden"), min("planned_opponent_archetypes"."created_at")
FROM "planned_opponent_archetypes"
INNER JOIN "archetype_merges" ON "archetype_merges"."archetype_id" = "planned_opponent_archetypes"."archetype_id"
WHERE "archetype_merges"."archetype_id" <> "archetype_merges"."kept_id"
GROUP BY "planned_opponent_archetypes"."planned_opponent_id", "archetype_merges"."kept_id"
ON CONFLICT ("planned_opponent_id", "archetype_id") DO UPDATE SET
	"hidden" = "planned_opponent_archetypes"."hidden" AND excluded."hidden";--> statement-breakpoint
-- It takes the colour of the one used most that has any, and every description there was.
UPDATE "archetypes" SET "color" = "merged"."color", "description" = coalesce("merged"."description", '')
FROM (
	SELECT "kept_id",
		(array_agg("color" ORDER BY "uses" DESC, "rank") FILTER (WHERE "color" IS NOT NULL))[1] AS "color",
		(
			SELECT string_agg("texts"."description", E'\n\n' ORDER BY "texts"."rank")
			FROM (
				SELECT "same"."description", min("same"."rank") AS "rank"
				FROM "archetype_merges" AS "same"
				WHERE "same"."kept_id" = "archetype_merges"."kept_id" AND "same"."description" <> ''
				GROUP BY "same"."description"
			) AS "texts"
		) AS "description"
	FROM "archetype_merges"
	GROUP BY "kept_id"
) AS "merged"
WHERE "merged"."kept_id" = "archetypes"."id";--> statement-breakpoint
DELETE FROM "archetypes" USING "archetype_merges"
WHERE "archetype_merges"."archetype_id" = "archetypes"."id"
	AND "archetype_merges"."archetype_id" <> "archetype_merges"."kept_id";--> statement-breakpoint
ALTER TABLE "archetypes" DROP CONSTRAINT "archetypes_format_id_formats_id_fk";--> statement-breakpoint
DROP INDEX "archetypes_format_id_index";--> statement-breakpoint
DROP INDEX "archetypes_owner_format_name_unique";--> statement-breakpoint
ALTER TABLE "archetypes" DROP COLUMN "format_id";
