import { describe, expect, it } from 'vitest';
import { defaultHits } from './defaultHits';
import { findSpecies } from './findSpecies';
import { pokemonFromSet } from './pokemonFromSet';
import { spriteIdOf } from './spriteIdOf';
import { withAbility } from './withAbility';
import { withForme } from './withForme';
import { withItem } from './withItem';
import { withMove } from './withMove';
import { withStat } from './withStat';

describe('pokemonFromSet', () => {
	it('starts a set holding its mega stone as the mega', () => {
		const pokemon = pokemonFromSet('Charizard', { item: 'Charizardite Y', ability: 'Blaze' });

		expect(pokemon).toMatchObject({
			forme: 'Mega Charizard Y',
			ability: 'Drought',
			baseAbility: 'Blaze',
			item: 'Charizardite Y',
		});
		expect(pokemon.base.sa).toBe(159);
	});

	it('mega evolves the Pokémon of Regulation M-D', () => {
		expect(pokemonFromSet('Heatran', { item: 'Heatranite' })).toMatchObject({
			forme: 'Mega Heatran',
			ability: 'Water Compaction',
		});
		expect(pokemonFromSet('Tatsugiri-Droopy', { item: 'Tatsugirinite' })).toMatchObject({
			forme: 'Mega Tatsugiri',
			ability: 'Special Order',
			item: 'Tatsugirinite',
		});
	});

	it('leaves out what the format does not have', () => {
		const pokemon = pokemonFromSet('Garchomp', {
			item: 'Not An Item',
			moves: ['Not A Move', 'Earthquake'],
		});

		expect(pokemon.item).toBe('');
		expect(pokemon.moves.map((move) => move.name)).toEqual([
			'(No Move)',
			'Earthquake',
			'(No Move)',
			'(No Move)',
		]);
	});

	it('starts at full HP with the Stat Points given', () => {
		const pokemon = pokemonFromSet('Garchomp', { sps: { hp: 32 } });

		expect(pokemon.currentHp).toBe(215);
	});
});

describe('findSpecies', () => {
	it.each([
		['Garchomp', 'Garchomp'],
		['Charizard-Mega-Y', 'Charizard'],
		['Lycanroc', 'Lycanroc-Midday'],
		['Sirfetch’d', "Sirfetch'd"],
		['Palafin-Hero', 'Palafin'],
		['Ninetales-Alola', 'Ninetales-Alola'],
		['Heatran-Mega', 'Heatran'],
		['Tatsugiri', 'Tatsugiri-Curly'],
		['Tatsugiri-Droopy-Mega', 'Tatsugiri-Droopy'],
	])('finds %s', (name, species) => {
		expect(findSpecies(name)).toBe(species);
	});

	it('says when the format does not have a species', () => {
		expect(findSpecies('Amoonguss')).toBeNull();
	});
});

describe('spriteIdOf', () => {
	it.each([
		['Garchomp', 'garchomp'],
		['Mega Charizard Y', 'charizard-megay'],
		['Mega Kangaskhan', 'kangaskhan-mega'],
		['Tauros-Paldea-Combat', 'tauros-paldeacombat'],
		['Kommo-o', 'kommoo'],
		["Farfetch'd", 'farfetchd'],
		['Mr. Rime', 'mrrime'],
		['Lycanroc-Midday', 'lycanroc'],
		['Aegislash-Shield', 'aegislash'],
		['Mega Meowstic', 'meowstic-mmega'],
		['Porygon-Z', 'porygonz'],
		['Tatsugiri-Curly', 'tatsugiri'],
	])('names the sprite of %s', (forme, spriteId) => {
		expect(spriteIdOf(forme)).toBe(spriteId);
	});

	it.each([
		['Mega Tatsugiri', 'Tatsugiri-Droopy', 'tatsugiri-droopymega'],
		['Mega Meowstic', 'Meowstic-F', 'meowstic-fmega'],
	])('names the sprite of %s from %s', (forme, species, spriteId) => {
		expect(spriteIdOf(forme, species)).toBe(spriteId);
	});
});

describe('withStat', () => {
	it('keeps the share of HP left when HP changes', () => {
		const pokemon = { ...pokemonFromSet('Garchomp', null), currentHp: 92 };

		expect(withStat(pokemon, 'sps', 'hp', 32).currentHp).toBe(108);
	});
});

describe('withForme', () => {
	it('goes back to the ability the base forme had', () => {
		const mega = pokemonFromSet('Charizard', { item: 'Charizardite Y', ability: 'Blaze' });

		expect(withForme(mega, 'Charizard')).toMatchObject({ forme: 'Charizard', ability: 'Blaze' });
	});
});

describe('withItem', () => {
	it('sets the status of an orb, and takes it away with the orb', () => {
		const pokemon = withItem(pokemonFromSet('Garchomp', null), 'Flame Orb');

		expect(pokemon.status).toBe('Burned');
		expect(withItem(pokemon, 'Leftovers').status).toBe('Healthy');
	});

	it('keeps a status the user set', () => {
		const pokemon = { ...pokemonFromSet('Garchomp', null), status: 'Paralyzed' };

		expect(withItem(pokemon, 'Leftovers').status).toBe('Paralyzed');
	});
});

describe('hits', () => {
	it('assumes three of two to five, or as many as Skill Link and Loaded Dice give', () => {
		expect(defaultHits([2, 5], '', '')).toBe(3);
		expect(defaultHits([2, 5], '', 'Loaded Dice')).toBe(4);
		expect(defaultHits([2, 5], 'Skill Link', '')).toBe(5);
	});

	it('follows the ability once the move is there', () => {
		const pokemon = withMove(pokemonFromSet('Garchomp', null), 0, 'Bullet Seed');

		expect(pokemon.moves[0].hits).toBe(3);
		expect(withAbility(pokemon, 'Skill Link').moves[0].hits).toBe(5);
	});
});
