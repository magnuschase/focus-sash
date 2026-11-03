import type { MatchResult, Matchup, TeamMatchups } from '@focus-sash/contracts';
import type { MonLookup } from './MonLookup.type';
import type { ITeamGame } from './TeamGame.interface';
import { toPercent } from './toPercent';
import { toWinRecord } from './toWinRecord';

/** Games a Pokémon needs to be seen in before it is ranked among the best, worst or most brought. */
export const MIN_ENCOUNTERS = 3;
const RANKED_SHOWN = 5;

interface IResults {
	/** Results of the games it was in the six (or brought). */
	seen: MatchResult[];
	/** Result of each match it was in. */
	matches: Map<string, MatchResult | null>;
	/** Results of the games it was brought. */
	brought: MatchResult[];
}

/**
 * How the team does against each Pokémon its opponents had: the record in the games it was in their
 * six (the matchup against teams with it), by match, and in the games they brought it. Rankings
 * use the first, so a Pokémon that only came in the games the team lost does not read as unbeaten
 * or unbeatable. Games without a result are left out.
 */
export const computeMatchups = (games: ITeamGame[], mon: MonLookup): TeamMatchups => {
	const results = new Map<string, IResults>();
	const resultsOf = (speciesId: string) => {
		const existing = results.get(speciesId);
		if (existing) {
			return existing;
		}
		const created: IResults = { seen: [], matches: new Map(), brought: [] };
		results.set(speciesId, created);
		return created;
	};
	let played = 0;
	games.forEach((game) => {
		const { result } = game;
		if (result === null) {
			return;
		}
		played += 1;
		const brought = new Set(game.opponentPicks.map((pick) => pick.speciesId));
		new Set([...game.opponentSix, ...brought]).forEach((speciesId) => {
			const entry = resultsOf(speciesId);
			entry.seen.push(result);
			entry.matches.set(game.matchId, game.matchResult);
		});
		brought.forEach((speciesId) => resultsOf(speciesId).brought.push(result));
	});

	const table: Matchup[] = [...results]
		.map(([speciesId, entry]) => ({
			mon: mon(speciesId),
			vs: toWinRecord(entry.seen),
			matches: toWinRecord([...entry.matches.values()]),
			brought: toWinRecord(entry.brought),
			attendancePct: toPercent(entry.brought.length, entry.seen.length),
		}))
		.sort((a, b) => b.vs.games - a.vs.games || a.mon.name.localeCompare(b.mon.name));
	const ranked = table.filter((row) => row.vs.games >= MIN_ENCOUNTERS);
	const by =
		(value: (row: Matchup) => number | null, direction: 1 | -1) => (a: Matchup, b: Matchup) =>
			direction * ((value(a) ?? 0) - (value(b) ?? 0)) || b.vs.games - a.vs.games;
	const top = (value: (row: Matchup) => number | null, direction: 1 | -1) =>
		[...ranked].sort(by(value, direction)).slice(0, RANKED_SHOWN);

	return {
		games: played,
		minEncounters: MIN_ENCOUNTERS,
		table,
		best: top((row) => row.vs.winPct, -1),
		worst: top((row) => row.vs.winPct, 1),
		highestAttendance: top((row) => row.attendancePct, -1),
		lowestAttendance: top((row) => row.attendancePct, 1),
	};
};
