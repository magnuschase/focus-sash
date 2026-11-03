import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ShowdownReplaySchema, type ShowdownReplay } from '@focus-sash/integrations';

/**
 * Anonymised public replays: one Reg M-C Bo3 set ("Trainer Red" vs "Trainer Blue"; Blue wins 2-1)
 * and a Bo1 game between "Trainer Green" and "Trainer Yellow".
 */
export const loadReplayFixture = (
	name: 'bo3-game1' | 'bo3-game2' | 'bo3-game3' | 'bo1'
): ShowdownReplay =>
	ShowdownReplaySchema.parse(
		JSON.parse(readFileSync(path.join(__dirname, 'fixtures', `${name}.json`), 'utf8'))
	);
