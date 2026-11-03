import { describe, expect, it } from 'vitest';
import { computePasrsReport } from './computePasrsReport';
import { toPasrsReportResponse } from './pasrs.mapper';
import { readPasrsTeam } from './readPasrsTeam';
import { toFormsTable } from './toFormsTable';

const PASTE = [
	'Sparky (Raichu) @ Focus Sash',
	'Ability: Lightning Rod',
	'- Fake Out',
	'- Thunderbolt',
	'',
	'Urshifu-Rapid-Strike @ Mystic Water',
	'Ability: Unseen Fist',
	'- Surging Strikes',
	'- Close Combat',
	'',
].join('\n');

describe('PASRS report', () => {
	it('reads the six from a stored paste with any line breaks', async () => {
		const team = await readPasrsTeam(PASTE);

		expect(team.map(({ species, nickname, item }) => [species, nickname, item])).toEqual([
			['Raichu', 'Sparky', 'Focus Sash'],
			['Urshifu-Rapid-Strike', '', 'Mystic Water'],
		]);
		expect(team[1]?.moves.slice(0, 2)).toEqual(['Surging Strikes', 'Close Combat']);
	});

	it('maps formes to the base species their moves are logged under', () => {
		expect(
			toFormsTable([
				{ id: 'raichu', name: 'Raichu', baseSpecies: 'Raichu', spriteId: 'raichu' },
				{
					id: 'urshifurapidstrike',
					name: 'Urshifu-Rapid-Strike',
					baseSpecies: 'Urshifu',
					spriteId: 'urshifu-rapidstrike',
				},
			])
		).toEqual({ 'Urshifu-Rapid-Strike': { simple: 'Urshifu', moves: 'Urshifu' } });
	});

	it('turns the empty cells of a report without games into nulls', async () => {
		const team = await readPasrsTeam(PASTE);
		const report = toPasrsReportResponse(
			'00000000-0000-4000-8000-000000000001',
			computePasrsReport([], team, {}),
			new Map([['raichu', 'raichu']])
		);

		expect(report.overall).toMatchObject({ played: 0, winPct: null });
		expect(report.overall.openTeamSheets).toEqual({ games: 0, wins: 0, winPct: null });
		expect(report.usage[0]).toEqual({
			mon: { name: 'Raichu', spriteId: 'raichu' },
			brought: { games: 0, wins: 0, winPct: null, usagePct: null },
			led: { games: 0, wins: 0, winPct: null, usagePct: null },
			mega: { games: 0, wins: 0, winPct: null },
		});
		expect(report.leadCombos).toEqual([
			{
				mons: [
					{ name: 'Raichu', spriteId: 'raichu' },
					{ name: 'Urshifu-Rapid-Strike', spriteId: null },
				],
				led: 0,
				wins: 0,
				winPct: null,
			},
		]);
		expect(report.moves[0]?.mon).toEqual({ name: 'Sparky', spriteId: 'raichu' });
	});
});
