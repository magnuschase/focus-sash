import { describe, expect, it } from 'vitest';
import { isSamePaste } from './isSamePaste';
import { rewritePasteSet } from './rewritePasteSet';

const PASTE = [
	'Incineroar @ Sitrus Berry',
	'Ability: Intimidate',
	'Careful Nature',
	'EVs: 32 HP / 2 Def / 32 SpD',
	'- Fake Out',
	'- Parting Shot',
].join('\r\n');

describe('isSamePaste', () => {
	it('reads two layouts of the same sets as the same paste', () => {
		expect(isSamePaste(PASTE, rewritePasteSet(PASTE, 1, {}))).toBe(true);
		expect(isSamePaste(`\n${PASTE}\n\n`, PASTE.replaceAll('\r\n', '\n'))).toBe(true);
	});

	it('tells a changed set apart', () => {
		expect(isSamePaste(PASTE, rewritePasteSet(PASTE, 1, { nature: 'Impish' }))).toBe(false);
	});
});
