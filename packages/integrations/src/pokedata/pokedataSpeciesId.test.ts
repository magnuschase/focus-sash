import { describe, expect, it } from 'vitest';
import { pokedataSpeciesId } from './pokedataSpeciesId';

describe('pokedataSpeciesId', () => {
	it.each([
		['Garchomp', 'garchomp'],
		['Kommo-o', 'kommoo'],
		["Sirfetch'd", 'sirfetchd'],
		['Mr. Mime', 'mrmime'],
		['Rotom [Wash Rotom]', 'rotomwash'],
		['Floette [Eternal Flower]', 'floetteeternal'],
		['Arcanine [Hisuian Form]', 'arcaninehisui'],
		['Ninetales [Alolan Form]', 'ninetalesalola'],
		['Slowking [Galarian Form]', 'slowkinggalar'],
		['Tauros [Paldean Form - Aqua Breed]', 'taurospaldeaaqua'],
		['Basculegion [Male]', 'basculegion'],
		['Basculegion [Female]', 'basculegionf'],
		['Indeedee [Female]', 'indeedeef'],
		['Lycanroc [Dusk Form]', 'lycanrocdusk'],
		['Lycanroc [Midday Form]', 'lycanroc'],
		['Maushold [Family of Three]', 'maushold'],
		['Maushold [Family of Four]', 'mausholdfour'],
		['Sinistcha [Unremarkable Form]', 'sinistcha'],
		['Sinistcha [Masterpiece Form]', 'sinistchamasterpiece'],
		['Squawkabilly [White Plumage]', 'squawkabillywhite'],
		['Squawkabilly [Green Plumage]', 'squawkabilly'],
		['Toxtricity [Amped Form]', 'toxtricity'],
		['Toxtricity [Low Key Form]', 'toxtricitylowkey'],
	])('reads %s', (name, id) => {
		expect(pokedataSpeciesId(name)).toBe(id);
	});
});
