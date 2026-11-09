import { describe, expect, it } from 'vitest';
import { parsePokedataTournamentId } from './parsePokedataTournamentId';

describe('parsePokedataTournamentId', () => {
	it.each([
		'https://www.pokedata.ovh/standings2/1000080',
		'https://pokedata.ovh/standings2/1000080/Masters',
		'pokedata.ovh/standings2/1000080/masters/?a=1',
		'  https://www.pokedata.ovh/standings2/1000080/#top ',
	])('reads %s', (link) => {
		expect(parsePokedataTournamentId(link)).toBe('1000080');
	});

	it.each([
		'https://www.pokedata.ovh/standings2/1000080/Senior',
		'https://www.pokedata.ovh/standingsVGC/0000195/masters/',
		'https://www.pokedata.ovh/standings2/',
		'https://evil.example/pokedata.ovh/standings2/1000080',
		'https://www.pokedata.ovh/standings2/../../secret',
		'1000080',
	])('refuses %s', (link) => {
		expect(parsePokedataTournamentId(link)).toBeNull();
	});
});
