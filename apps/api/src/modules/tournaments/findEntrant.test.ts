import { LimitlessStandingsSchema } from '@focus-sash/integrations';
import { describe, expect, it } from 'vitest';
import { findEntrant } from './findEntrant';

const standings = LimitlessStandingsSchema.parse([
	{ player: 'ash_k', name: 'Ash', placing: 3 },
	{ player: 'misty', name: 'Misty W', placing: 1 },
	{ player: 'brock', name: 'ash_k', placing: 8 },
]);

describe('findEntrant', () => {
	it('finds the user by username or by the name shown, whatever its case', () => {
		expect(findEntrant(standings, ['MISTY'])?.placing).toBe(1);
		expect(findEntrant(standings, ['nobody', ' misty w '])?.player).toBe('misty');
	});

	it('prefers a username over someone else showing it as their name', () => {
		expect(findEntrant(standings, ['ash_k'])?.player).toBe('ash_k');
	});

	it('is null when none of the names played', () => {
		expect(findEntrant(standings, ['gary'])).toBeNull();
		expect(findEntrant(standings, [])).toBeNull();
	});
});
