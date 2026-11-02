-- Formats available on Pokémon Showdown for Pokémon Champions VGC (ids are Showdown format ids).
INSERT INTO "formats" ("id", "name", "game", "regulation", "best_of") VALUES
	('gen9championsvgc2026regmc', '[Gen 9 Champions] VGC 2026 Reg M-C', 'CHAMPIONS', 'M-C', 1),
	('gen9championsvgc2026regmcbo3', '[Gen 9 Champions] VGC 2026 Reg M-C (Bo3)', 'CHAMPIONS', 'M-C', 3),
	('gen9championsvgc2026regmb', '[Gen 9 Champions] VGC 2026 Reg M-B', 'CHAMPIONS', 'M-B', 1)
ON CONFLICT ("id") DO NOTHING;
