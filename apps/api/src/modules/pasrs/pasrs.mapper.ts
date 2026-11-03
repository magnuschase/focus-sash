import type { PasrsMatchup, PasrsMon, PasrsRecord, PasrsReport } from '@focus-sash/contracts';
import { toId } from '@focus-sash/integrations';
import type { PasrsComputation } from './computePasrsReport';

/** A sheet cell: a number, or text such as "N/A" or "" for an empty cell. */
type SheetNumber = number | string;

/** PASRS numbers stay as computed; its empty cells ("N/A", "", 0 / 0) become null. */
const toPercent = (value: SheetNumber): number | null =>
	typeof value === 'number' && Number.isFinite(value) ? value : null;

/** The parser names mega evolutions "Charizard-Y-Mega"; the species is "Charizard-Mega-Y". */
const megaSpeciesName = (mega: string) => mega.replace(/^(.*)-([XY])-Mega$/, '$1-Mega-$2');

const RESULT = { Win: 'WIN', Loss: 'LOSS' } as const;
const toResult = (result: string) => RESULT[result as keyof typeof RESULT] ?? null;

/** Every Pokémon name the report shows, so their sprites can be looked up in one query. */
export const collectMonNames = (report: PasrsComputation) =>
	[
		...report.team.map((mon) => mon.species),
		...report.usage.map((row) => row.mon),
		...report.leadCombos.table.flatMap((row) => [row.a, row.b]),
		...report.matchups.table.map((row) => row.mon),
		...report.matchByMatch.sets.flatMap((set) => set.oppSix),
		...report.games.flatMap((game) => [
			...game.playerUsed,
			...game.oppUsed,
			megaSpeciesName(game.playerMega),
			megaSpeciesName(game.oppMega),
		]),
	].filter(Boolean);

export const toPasrsReportResponse = (
	teamId: string,
	report: PasrsComputation,
	spriteIds: Map<string, string>
): PasrsReport => {
	const mon = (name: string): PasrsMon => ({ name, spriteId: spriteIds.get(toId(name)) ?? null });
	const mons = (names: string[]) => names.filter(Boolean).map(mon);
	const megaMon = (mega: string) => (mega ? mon(megaSpeciesName(mega)) : null);
	const record = (games: number, wins: number, winPct: SheetNumber): PasrsRecord => ({
		games,
		wins,
		winPct: toPercent(winPct),
	});
	const matchup = (row: PasrsComputation['matchups']['table'][number]): PasrsMatchup => ({
		mon: mon(row.mon),
		present: row.present,
		faced: row.faced,
		beaten: row.beaten,
		winPct: toPercent(row.winrate),
		attendancePct: toPercent(row.attendance),
	});
	const { overall, matchups } = report;

	return {
		teamId,
		replayCount: report.games.length,
		overall: {
			played: overall.played,
			wins: overall.wins,
			losses: overall.losses,
			// The sheet keeps this one as a fraction; every other rate is a percentage already.
			winPct: toPercent(overall.winPct * 100),
			openTeamSheets: record(overall.ots.games, overall.ots.wins, overall.ots.winPct),
			closedTeamSheets: record(overall.cts.games, overall.cts.wins, overall.cts.winPct),
		},
		usage: report.usage.map((brought, index) => {
			const led = report.leadUsage[index];
			const mega = report.megas[index];
			return {
				mon: mon(brought.mon),
				brought: {
					...record(brought.used, brought.won, brought.winrate),
					usagePct: toPercent(brought.usage),
				},
				led: {
					...record(led?.used ?? 0, led?.won ?? 0, led?.winrate ?? ''),
					usagePct: toPercent(led?.usage ?? ''),
				},
				mega: record(mega?.used ?? 0, mega?.won ?? 0, mega?.winrate ?? ''),
			};
		}),
		leadCombos: report.leadCombos.mostCommon.map((row) => ({
			mons: [mon(row.a), mon(row.b)],
			led: row.led,
			wins: row.won,
			winPct: toPercent(row.pct === '' ? '' : row.pct * 100),
		})),
		matchups: {
			table: [...matchups.table]
				.sort((a, b) => b.present - a.present || a.mon.localeCompare(b.mon))
				.map(matchup),
			best: matchups.best.map(matchup),
			worst: matchups.worst.map(matchup),
			highestAttendance: matchups.highestAttendance.map(matchup),
			lowestAttendance: matchups.lowestAttendance.map(matchup),
		},
		moves: report.moves.map((row, index) => {
			const member = report.team[index];
			return {
				mon: member ? { ...mon(member.species), name: member.display } : mon(row.mon),
				moves: row.moves.filter((move) => move.move !== ''),
			};
		}),
		matchByMatch: report.matchByMatch.sets.map((set) => ({
			opponent: set.opponent,
			result: toResult(set.result),
			games: set.resultString,
			opponentSix: mons(set.oppSix),
			replays: set.links.map((link) => (link === 'n/a' ? null : link)),
		})),
		gameByGame: report.games.map((game) => ({
			number: game.gameNum,
			url: game.url,
			opponent: game.opponent,
			result: toResult(game.result),
			leads: mons(game.playerLeads),
			back: mons(game.playerBack),
			opponentLeads: mons(game.oppLeads),
			opponentBack: mons(game.oppBack),
			mega: megaMon(game.playerMega),
			opponentMega: megaMon(game.oppMega),
			openTeamSheets: game.ots,
			setGame: game.bo3 ? game.gameNumber : null,
		})),
	};
};
