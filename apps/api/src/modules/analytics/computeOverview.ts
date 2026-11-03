import type { MatchSource, TeamOverview } from '@focus-sash/contracts';
import type { ITeamGame } from './TeamGame.interface';
import { toWinRecord } from './toWinRecord';

/** The team's record over games and over matches (a Bo3 set or a Bo1 game each). */
export const computeOverview = (games: ITeamGame[]): TeamOverview => {
	const matchResults = new Map(games.map((game) => [game.matchId, game.matchResult]));
	const sources = new Map<MatchSource, number>();
	games.forEach((game) => sources.set(game.source, (sources.get(game.source) ?? 0) + 1));
	const lastPlayed = games.reduce<Date | null>(
		(latest, game) => (!latest || game.playedAt > latest ? game.playedAt : latest),
		null
	);
	return {
		games: toWinRecord(games.map((game) => game.result)),
		matches: toWinRecord([...matchResults.values()]),
		lastPlayedAt: lastPlayed?.toISOString() ?? null,
		sources: [...sources].map(([source, count]) => ({ source, games: count })),
	};
};
