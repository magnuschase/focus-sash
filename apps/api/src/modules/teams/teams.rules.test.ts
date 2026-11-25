import type { IParsedTeamMember } from '@focus-sash/integrations';
import { describe, expect, it } from 'vitest';
import {
	findSpeciesClauseViolations,
	findUnknownSpecies,
	resolveTeamName,
	toStoredSpread,
} from './teams.rules';
import type { SpeciesRecord } from './TeamsRepository.interface';

const speciesRecord = (id: string, name: string, num: number): SpeciesRecord => ({
	id,
	num,
	name,
	baseSpecies: name.split('-')[0] ?? name,
	forme: null,
	types: ['Grass'],
	spriteId: id,
	isMega: false,
	sameAs: id,
	outOfBattle: null,
	isCosmetic: false,
	abilities: [],
	isNonstandard: null,
	updatedAt: new Date(),
});

const member = (slot: number, speciesId: string, speciesName = speciesId): IParsedTeamMember => ({
	slot,
	speciesId,
	speciesName,
	nickname: null,
	item: null,
	ability: null,
	nature: null,
	evs: null,
	ivs: null,
	moves: [],
});

const KNOWN = [
	speciesRecord('ogerponwellspring', 'Ogerpon-Wellspring', 1017),
	speciesRecord('ogerponhearthflame', 'Ogerpon-Hearthflame', 1017),
	speciesRecord('incineroar', 'Incineroar', 727),
];

describe('teams rules', () => {
	it('reports members whose species is not in the dex', () => {
		const unknown = findUnknownSpecies(
			[member(1, 'incineroar'), member(2, 'fakemon', 'Fakemon')],
			KNOWN
		);
		expect(unknown.map((entry) => entry.speciesName)).toEqual(['Fakemon']);
	});

	it('treats two forms with the same dex number as a species clause violation', () => {
		expect(
			findSpeciesClauseViolations(KNOWN, [
				member(1, 'ogerponwellspring'),
				member(2, 'incineroar'),
				member(3, 'ogerponhearthflame'),
			])
		).toEqual(['Ogerpon-Wellspring and Ogerpon-Hearthflame are the same Pokémon (#1017)']);
		expect(
			findSpeciesClauseViolations(KNOWN, [member(1, 'ogerponwellspring'), member(2, 'incineroar')])
		).toEqual([]);
	});

	it('names a team from the input, then the paste title, then a placeholder', () => {
		expect(resolveTeamName('  Sun Room ', 'Paste title')).toBe('Sun Room');
		expect(resolveTeamName(undefined, 'Paste title')).toBe('Paste title');
		expect(resolveTeamName(undefined, '  ')).toBe('Untitled team');
		expect(resolveTeamName('x'.repeat(80), undefined)).toHaveLength(60);
	});

	it('keeps only the stats that have Stat Points, and none when no stat has', () => {
		expect(toStoredSpread({ hp: 32, atk: 0, def: 2, spa: 0, spd: 0, spe: 32 })).toEqual({
			hp: 32,
			def: 2,
			spe: 32,
		});
		expect(toStoredSpread({ hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 })).toBeNull();
	});
});
