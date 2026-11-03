import type { Match, PickMon, PlayedGame, StatsMon } from '@focus-sash/contracts';
import { replayUrl } from '@focus-sash/integrations';
import { pickPlayerName } from '../../common/showdown/pickPlayerName';
import type { IGameRecord, IPickRecord, MatchRecord } from './MatchesRepository.interface';
import { parseElo } from './parseElo';

export interface IMatchesLookups {
	mon: (speciesId: string) => StatsMon;
	picksOf: (gameId: string) => { self: IPickRecord[]; opponent: IPickRecord[] };
	sixOf: (matchId: string) => string[];
	showdownNames: string[];
}

const toPickMons = (picks: IPickRecord[], { mon }: IMatchesLookups): PickMon[] =>
	picks.map((pick) => ({ ...mon(pick.speciesId), megaEvolved: pick.megaEvolved }));

/** Ratings of both sides from the replay; null for unrated games. */
const toElo = (game: IGameRecord, showdownNames: string[]): PlayedGame['elo'] => {
	if (!game.replay?.raw.elo) {
		return null;
	}
	const { raw } = game.replay;
	const player = pickPlayerName(raw, game.opponentName, showdownNames);
	const p1 = { before: parseElo(raw.elo.p1Start), after: parseElo(raw.elo.p1End) };
	const p2 = { before: parseElo(raw.elo.p2Start), after: parseElo(raw.elo.p2End) };
	if ([p1.before, p1.after, p2.before, p2.after].every((value) => value === null)) {
		return null;
	}
	return player === raw.p2 ? { self: p2, opponent: p1 } : { self: p1, opponent: p2 };
};

const toReplayUrl = (game: IGameRecord) =>
	game.replay ? replayUrl({ id: game.replay.id, password: game.replay.password }) : null;

export const toPlayedGameResponse = (game: IGameRecord, lookups: IMatchesLookups): PlayedGame => {
	const picks = lookups.picksOf(game.id);
	return {
		id: game.id,
		matchId: game.matchId,
		source: game.source,
		opponentName: game.opponentName,
		bestOf: game.bestOf,
		gameNumber: game.gameNumber,
		result: game.result,
		playedAt: game.playedAt.toISOString(),
		replayUrl: toReplayUrl(game),
		opponentSix: lookups.sixOf(game.matchId).map(lookups.mon),
		picks: toPickMons(picks.self, lookups),
		opponentPicks: toPickMons(picks.opponent, lookups),
		elo: toElo(game, lookups.showdownNames),
		notes: game.notes,
	};
};

export const toMatchResponse = (
	match: MatchRecord,
	matchGames: IGameRecord[],
	lookups: IMatchesLookups
): Match => ({
	id: match.id,
	teamId: match.teamId,
	source: match.source,
	opponentName: match.opponentName,
	roundLabel: match.roundLabel,
	bestOf: match.bestOf,
	result: match.result,
	score: {
		wins: matchGames.filter((game) => game.result === 'WIN').length,
		losses: matchGames.filter((game) => game.result === 'LOSS').length,
	},
	playedAt: match.playedAt.toISOString(),
	notes: match.notes,
	version: match.version,
	opponentSix: lookups.sixOf(match.id).map(lookups.mon),
	games: matchGames.map((game) => {
		const picks = lookups.picksOf(game.id);
		return {
			id: game.id,
			gameNumber: game.gameNumber,
			result: game.result,
			replayUrl: toReplayUrl(game),
			picks: toPickMons(picks.self, lookups),
			opponentPicks: toPickMons(picks.opponent, lookups),
		};
	}),
});
