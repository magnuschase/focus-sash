import type { MatchResult, MatchSource, TeamOverview } from '@focus-sash/contracts';
import type { ITeamGame } from './TeamGame.interface';
import { toWinRecord } from './toWinRecord';

/**
 * The team's record over games and over matches (a Bo3 set or a Bo1 game each), and over Bo3 sets
 * and Bo1 games apart, with the sets not decided yet.
 */
export const computeOverview = (games: ITeamGame[]): TeamOverview => {
	const matches = new Map<string, { bestOf: number; result: MatchResult | null }>(
		games.map((game) => [game.matchId, { bestOf: game.bestOf, result: game.matchResult }])
	);
	const sets = [...matches.values()].filter((match) => match.bestOf === 3);
	const bo1 = [...matches.values()].filter((match) => match.bestOf === 1);
	const sources = new Map<MatchSource, number>();
	games.forEach((game) => sources.set(game.source, (sources.get(game.source) ?? 0) + 1));
	const lastPlayed = games.reduce<Date | null>(
		(latest, game) => (!latest || game.playedAt > latest ? game.playedAt : latest),
		null
	);
	return {
		games: toWinRecord(games.map((game) => game.result)),
		matches: toWinRecord([...matches.values()].map((match) => match.result)),
		bo3Sets: toWinRecord(sets.map((match) => match.result)),
		unfinishedSets: sets.filter((match) => match.result === null).length,
		bo1Games: toWinRecord(bo1.map((match) => match.result)),
		lastPlayedAt: lastPlayed?.toISOString() ?? null,
		sources: [...sources].map(([source, count]) => ({ source, games: count })),
	};
};
