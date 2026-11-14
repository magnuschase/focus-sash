import { describe, expect, it } from 'vitest';
import sample from './__fixtures__/pokedex.sample.json';
import { PokedexSchema } from './pokedex.schema';
import { toSpeciesRecords } from './toSpeciesRecords';

const records = toSpeciesRecords(PokedexSchema.parse(sample));
const byId = new Map(records.map((record) => [record.id, record]));

describe('toSpeciesRecords', () => {
	it('builds Showdown sprite ids for forms and megas', () => {
		expect(byId.get('urshifurapidstrike')).toMatchObject({
			name: 'Urshifu-Rapid-Strike',
			baseSpecies: 'Urshifu',
			forme: 'Rapid-Strike',
			spriteId: 'urshifu-rapidstrike',
			isMega: false,
		});
		expect(byId.get('charizardmegax')).toMatchObject({ spriteId: 'charizard-megax', isMega: true });
		expect(byId.get('fluttermane')).toMatchObject({
			baseSpecies: 'Flutter Mane',
			forme: null,
			spriteId: 'fluttermane',
			types: ['Ghost', 'Fairy'],
		});
	});

	it('counts a form as its base species only when it only looks different or changes in battle', () => {
		expect(byId.get('mausholdfour')?.sameAs).toBe('maushold');
		expect(byId.get('palafinhero')?.sameAs).toBe('palafin');
		// Other types or abilities make another Pokémon; a Mega form is handled as such.
		expect(byId.get('ninetalesalola')?.sameAs).toBe('ninetalesalola');
		expect(byId.get('ninetales')?.sameAs).toBe('ninetales');
		expect(byId.get('dragonitemega')?.sameAs).toBe('dragonitemega');
	});

	it('lists the abilities in order, hidden last', () => {
		expect(byId.get('kingambit')?.abilities).toEqual(['Defiant', 'Supreme Overlord', 'Pressure']);
		expect(byId.get('charizardmegax')?.abilities).toEqual([]);
	});

	it('keeps Champions megas marked as non-standard in Scarlet/Violet', () => {
		expect(byId.get('dragonitemega')).toMatchObject({ isMega: true, isNonstandard: 'Future' });
		expect(byId.get('charizardmegax')?.isNonstandard).toBe('Past');
	});

	it('drops CAP entries and entries without a dex number', () => {
		expect(byId.has('syclar')).toBe(false);
		expect(byId.has('burmysandy')).toBe(false);
		expect(records).toHaveLength(12);
	});
});
