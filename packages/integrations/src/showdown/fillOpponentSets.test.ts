import { describe, expect, it } from 'vitest';
import { fillOpponentSets } from './fillOpponentSets';
import type { IOpponentSet } from './OpponentSet.interface';
import type { ISheetNames } from './SheetNames.interface';

const member = (
	slot: number,
	speciesId: string,
	set: Partial<IOpponentSet> = {}
): IOpponentSet & { slot: number } => ({
	slot,
	speciesId,
	item: null,
	ability: null,
	nature: null,
	moves: [],
	...set,
});

const names: ISheetNames = {
	items: new Map([['charizarditey', 'Charizardite Y']]),
	moves: new Map([
		['heatwave', 'Heat Wave'],
		['protect', 'Protect'],
	]),
	abilities: new Map([['charizard', ['Blaze', 'Solar Power']]]),
	baseOf: (speciesId) => (speciesId === 'urshifurapidstrike' ? 'urshifu' : speciesId),
};

describe('fillOpponentSets', () => {
	it("takes what the notes do not say from the sheet, in the dex's names", () => {
		const { members, filled } = fillOpponentSets(
			[member(1, 'charizard'), member(2, 'urshifu', { item: 'Focus Sash' })],
			[
				{
					species: 'Charizard',
					item: 'CharizarditeY',
					ability: 'SolarPower',
					moves: ['HeatWave', 'Protect'],
					nature: 'Timid',
				},
				{
					species: 'Urshifu-Rapid-Strike',
					item: 'MysticWater',
					ability: 'UnseenFist',
					moves: ['SurgingStrikes'],
					nature: 'Jolly',
				},
			],
			names
		);

		expect(filled).toBe(true);
		expect(members).toEqual([
			member(1, 'charizard', {
				item: 'Charizardite Y',
				ability: 'Solar Power',
				nature: 'Timid',
				moves: ['Heat Wave', 'Protect'],
			}),
			// A forme from team preview takes the set of its base species; the noted item stays.
			member(2, 'urshifu', {
				item: 'Focus Sash',
				ability: 'Unseen Fist',
				nature: 'Jolly',
				moves: ['Surging Strikes'],
			}),
		]);
	});

	it('leaves the six as it is when the sheet adds nothing', () => {
		const noted = [
			member(1, 'charizard', {
				item: 'Charizardite Y',
				ability: 'Blaze',
				nature: 'Timid',
				moves: ['Protect'],
			}),
		];
		const { members, filled } = fillOpponentSets(
			noted,
			[
				{
					species: 'Charizard',
					item: 'CharizarditeY',
					ability: 'SolarPower',
					moves: ['HeatWave'],
					nature: 'Modest',
				},
			],
			names
		);

		expect(filled).toBe(false);
		expect(members[0]).toBe(noted[0]);
		expect(fillOpponentSets([member(1, 'gholdengo')], [], names)).toEqual({
			members: [member(1, 'gholdengo')],
			filled: false,
		});
	});
});
