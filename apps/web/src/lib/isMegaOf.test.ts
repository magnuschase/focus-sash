import { describe, expect, it } from 'vitest';
import { isMegaOf } from './isMegaOf';

describe('isMegaOf', () => {
	it.each([
		['Charizard-Mega-Y', 'Charizard'],
		['Floette-Mega', 'Floette-Eternal'],
		// These stones have a mega for each forme, and the dex names only the first one.
		['Tatsugiri-Curly-Mega', 'Tatsugiri'],
		['Tatsugiri-Curly-Mega', 'Tatsugiri-Droopy'],
		['Tatsugiri-Curly-Mega', 'Tatsugiri-Stretchy'],
		['Meowstic-M-Mega', 'Meowstic'],
		['Meowstic-M-Mega', 'Meowstic-F'],
	])('%s is a mega of %s', (mega, species) => {
		expect(isMegaOf(mega, species)).toBe(true);
	});

	it.each([
		['Tatsugiri-Curly-Mega', 'Dondozo'],
		['Mewtwo-Mega-X', 'Mew'],
		['Gengar-Mega', 'Haunter'],
	])('%s is not a mega of %s', (mega, species) => {
		expect(isMegaOf(mega, species)).toBe(false);
	});
});
