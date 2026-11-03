import type { Matchup, TeamMatchups } from '@focus-sash/contracts';
import type { MonLookup } from './MonLookup.type';
import type { ITeamGame } from './TeamGame.interface';
import { toPercent } from './toPercent';

/** Encounters a Pokémon needs before it is ranked among the best, worst or most brought. */
export const MIN_ENCOUNTERS = 3;
const RANKED_SHOWN = 5;

interface ICounts {
	present: number;
	faced: number;
	wins: number;
	losses: number;
}

/**
 * How the team does against each Pokémon its opponents had: games it was in their six, games they
 * brought it and how those went. Games without a result are left out.
 */
export const computeMatchups = (games: ITeamGame[], mon: MonLookup): TeamMatchups => {
	const played = games.filter((game) => game.result !== null);
	const counts = new Map<string, ICounts>();
	const countsOf = (speciesId: string) => {
		const existing = counts.get(speciesId);
		if (existing) {
			return existing;
		}
		const created = { present: 0, faced: 0, wins: 0, losses: 0 };
		counts.set(speciesId, created);
		return created;
	};
	played.forEach((game) => {
		const faced = new Set(game.opponentPicks.map((pick) => pick.speciesId));
		new Set([...game.opponentSix, ...faced]).forEach((speciesId) => {
			countsOf(speciesId).present += 1;
		});
		faced.forEach((speciesId) => {
			const entry = countsOf(speciesId);
			entry.faced += 1;
			entry.wins += game.result === 'WIN' ? 1 : 0;
			entry.losses += game.result === 'LOSS' ? 1 : 0;
		});
	});

	const table: Matchup[] = [...counts]
		.map(([speciesId, entry]) => ({
			mon: mon(speciesId),
			...entry,
			winPct: toPercent(entry.wins, entry.faced),
			attendancePct: toPercent(entry.faced, entry.present),
		}))
		.sort((a, b) => b.present - a.present || a.mon.name.localeCompare(b.mon.name));
	const met = table.filter((row) => row.faced >= MIN_ENCOUNTERS);
	const seen = table.filter((row) => row.present >= MIN_ENCOUNTERS);
	const by =
		(value: (row: Matchup) => number | null, direction: 1 | -1, count: (row: Matchup) => number) =>
		(a: Matchup, b: Matchup) =>
			direction * ((value(a) ?? 0) - (value(b) ?? 0)) || count(b) - count(a);

	return {
		games: played.length,
		minEncounters: MIN_ENCOUNTERS,
		table,
		best: [...met]
			.sort(
				by(
					(row) => row.winPct,
					-1,
					(row) => row.faced
				)
			)
			.slice(0, RANKED_SHOWN),
		worst: [...met]
			.sort(
				by(
					(row) => row.winPct,
					1,
					(row) => row.faced
				)
			)
			.slice(0, RANKED_SHOWN),
		highestAttendance: [...seen]
			.sort(
				by(
					(row) => row.attendancePct,
					-1,
					(row) => row.present
				)
			)
			.slice(0, RANKED_SHOWN),
		lowestAttendance: [...seen]
			.sort(
				by(
					(row) => row.attendancePct,
					1,
					(row) => row.present
				)
			)
			.slice(0, RANKED_SHOWN),
	};
};
