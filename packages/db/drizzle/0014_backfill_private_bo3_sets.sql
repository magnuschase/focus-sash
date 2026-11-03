-- Private Bo3 sets link to "/game-bestof3-<format>-<number>-<password>pw"; the parser used to miss
-- them, so their cached replays have no set id and their games were filed as separate matches.
UPDATE "replays"
SET "best_of_set_id" = substring("log" from 'href="/game-(bestof3-[a-z0-9]+-[0-9]+)')
WHERE "best_of_set_id" IS NULL AND "log" LIKE '%|uhtml|bestof|%';
