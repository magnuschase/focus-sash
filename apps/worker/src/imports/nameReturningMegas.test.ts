import { parseReplay } from '@focus-sash/pasrs';
import { describe, expect, it } from 'vitest';
import { nameReturningMegas } from './nameReturningMegas';

/** The first Pokémon mega evolves, makes room for the third and comes back; then the fourth comes in. */
const logOf = (name: string, mega: string, stone: string) =>
	[
		'|player|p1|Trainer Red|1|',
		'|player|p2|Trainer Blue|2|',
		`|switch|p1a: Sushi|${name}, L50, M|100/100`,
		'|switch|p1b: Gengar|Gengar, L50, M|100/100',
		`|switch|p2a: Sushi|Incineroar, L50, M|100/100`,
		'|turn|1',
		`|detailschange|p1a: Sushi|${mega}, L50, M`,
		`|-mega|p1a: Sushi|${name}|${stone}`,
		'|switch|p1a: Farigiraf|Farigiraf, L50, F|100/100',
		'|turn|2',
		`|switch|p1b: Sushi|${mega}, L50, M|80/100|[from] Parting Shot`,
		`|drag|p1a: Dondozo|Dondozo, L50, M|100/100`,
	].join('\n');

const parse = (log: string) =>
	parseReplay({ log, format: '[Gen 9 Champions] VGC 2026 Reg M-D', uploadtime: 0 }, '');

describe('nameReturningMegas', () => {
	it.each([
		['Tatsugiri', 'Tatsugiri-Curly-Mega', 'Tatsugirinite'],
		['Tatsugiri-Droopy', 'Tatsugiri-Droopy-Mega', 'Tatsugirinite'],
		['Meowstic', 'Meowstic-M-Mega', 'Meowsticite'],
		['Floette-Eternal', 'Floette-Mega', 'Floettite'],
		['Garchomp', 'Garchomp-Mega-Z', 'Garchompite Z'],
		['Charizard', 'Charizard-Mega-Y', 'Charizardite Y'],
	])('counts %s once when it comes back as %s', (name, mega, stone) => {
		const { p1Used } = parse(nameReturningMegas(logOf(name, mega, stone)));

		expect(p1Used).toEqual([name, 'Gengar', 'Farigiraf', 'Dondozo']);
	});

	it('changes nothing but the name in those switches', () => {
		const log = logOf('Floette-Eternal', 'Floette-Mega', 'Floettite');
		const line = '|switch|p1b: Sushi|Floette-Mega, L50, M|80/100|[from] Parting Shot';

		expect(nameReturningMegas(log)).toBe(
			log.replace(line, line.replace('Floette-Mega', 'Floette-Eternal'))
		);
	});

	it('leaves a mega that was not seen before as it is', () => {
		const log = '|switch|p1a: Sushi|Floette-Mega, L50, F|100/100';

		expect(nameReturningMegas(log)).toBe(log);
	});
});
