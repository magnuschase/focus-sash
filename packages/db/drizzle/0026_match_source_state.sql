ALTER TABLE "matches" ADD COLUMN "source_state" jsonb;--> statement-breakpoint
ALTER TABLE "matches" ADD COLUMN "source_proposal" jsonb;;--> statement-breakpoint
-- A Limitless round's baseline is what its import stored: its first IMPORT revision.
UPDATE "matches" SET "source_state" = jsonb_build_object(
	'opponentName', "first"."snapshot"->'match'->'opponentName',
	'roundLabel', "first"."snapshot"->'match'->'roundLabel',
	'bestOf', "first"."snapshot"->'match'->'bestOf',
	'result', "first"."snapshot"->'match'->'result',
	'games', (
		SELECT coalesce(jsonb_agg("game"->'result' ORDER BY ("game"->>'gameNumber')::int), '[]'::jsonb)
		FROM jsonb_array_elements("first"."snapshot"->'games') AS "game"
	),
	'opponentTeam', (
		SELECT coalesce(jsonb_agg(jsonb_build_object(
			'speciesId', "member"->'speciesId',
			'item', "member"->'item',
			'ability', "member"->'ability',
			'nature', "member"->'nature',
			'moves', "member"->'moves'
		) ORDER BY ("member"->>'slot')::int), '[]'::jsonb)
		FROM jsonb_array_elements("first"."snapshot"->'opponentTeam') AS "member"
	)
)
FROM (
	SELECT DISTINCT ON ("match_id") "match_id", "snapshot"
	FROM "match_revisions"
	WHERE "source" = 'IMPORT'
	ORDER BY "match_id", "revision"
) AS "first"
WHERE "first"."match_id" = "matches"."id" AND "matches"."source" = 'LIMITLESS';
