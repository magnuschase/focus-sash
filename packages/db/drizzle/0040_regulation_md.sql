-- Pokémon Champions' Regulation M-D, with its Showdown ladders (Bo1 and Bo3). Reg M-C stays: its
-- ladders are still played, and its teams and matches keep their format.
INSERT INTO "formats" ("id", "name", "game", "regulation", "showdown_ids") VALUES
	(
		'gen9championsvgc2026regmd',
		'[Gen 9 Champions] VGC 2026 Reg M-D',
		'CHAMPIONS',
		'M-D',
		ARRAY['gen9championsvgc2026regmd', 'gen9championsvgc2026regmdbo3']
	)
ON CONFLICT ("id") DO NOTHING;
