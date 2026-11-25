import type { Match, MatchDetail, PickMon, PlayedGame, StatsMon } from '@focus-sash/contracts';
import { replayUrl, teamPreviewSpeciesId, toId } from '@focus-sash/integrations';
import { pickPlayerName } from '../../common/showdown/pickPlayerName';
import type {
	IGameRecord,
	IMatchTagRecord,
	IOpponentMemberRecord,
	IPickRecord,
	MatchRecord,
} from './MatchesRepository.interface';
import type { IOffPasteMoveRecord } from './findOffPasteMoves';
import { parseElo } from './parseElo';
import type { ITeamFit } from './teamFitOf';

export interface IMatchesLookups {
	mon: (speciesId: string) => StatsMon;
	picksOf: (gameId: string) => { self: IPickRecord[]; opponent: IPickRecord[] };
	sixOf: (matchId: string) => string[];
	tagsOf: (matchId: string) => IMatchTagRecord[];
	/** Null for a match without a replay. */
	fitOf: (matchId: string) => ITeamFit | null;
	offPasteOf: (gameId: string) => IOffPasteMoveRecord[];
	showdownNames: string[];
}

/** How the match's six fits the user's teams, and that six as team preview showed it. */
const toFit = (matchId: string, { fitOf, mon }: IMatchesLookups) => {
	const fit = fitOf(matchId);
	return {
		fit: fit?.fit ?? null,
		fitTeamId: fit?.fit === 'OTHER_TEAM' ? fit.teamId : null,
		playerSix: (fit?.six ?? []).map((name) => ({
			...mon(teamPreviewSpeciesId(name)),
			name: name.replace(/-\*$/, ''),
		})),
	};
};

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
		videoUrl: game.videoUrl,
		...toFit(game.matchId, lookups),
		opponentSix: lookups.sixOf(game.matchId).map(lookups.mon),
		picks: toPickMons(picks.self, lookups),
		opponentPicks: toPickMons(picks.opponent, lookups),
		offPasteMoves: lookups.offPasteOf(game.id).map(({ member, battleName, move, count }) => ({
			mon: member
				? { speciesId: member.speciesId, name: battleName, spriteId: member.spriteId }
				: { ...lookups.mon(toId(battleName)), name: battleName },
			move,
			count,
			onTeam: member !== null,
		})),
		elo: toElo(game, lookups.showdownNames),
		notes: game.notes,
		reviewedAt: game.reviewedAt?.toISOString() ?? null,
	};
};

export const toMatchResponse = (
	match: MatchRecord,
	matchGames: IGameRecord[],
	lookups: IMatchesLookups
): Match => ({
	id: match.id,
	teamId: match.teamId,
	formatId: match.formatId,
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
	...toFit(match.id, lookups),
	opponentSix: lookups.sixOf(match.id).map(lookups.mon),
	tags: lookups.tagsOf(match.id),
	games: matchGames.map((game) => {
		const picks = lookups.picksOf(game.id);
		return {
			id: game.id,
			gameNumber: game.gameNumber,
			result: game.result,
			replayUrl: toReplayUrl(game),
			videoUrl: game.videoUrl,
			picks: toPickMons(picks.self, lookups),
			opponentPicks: toPickMons(picks.opponent, lookups),
		};
	}),
});

/** The match with all of its notes: the opponent's sets, every game's notes and the mega turns. */
export const toMatchDetailResponse = (
	match: MatchRecord,
	matchGames: IGameRecord[],
	opponentTeam: IOpponentMemberRecord[],
	lookups: IMatchesLookups,
	opponentSheetFromReplay: boolean,
	sourceProposal: MatchDetail['sourceProposal'] = null
): MatchDetail => {
	const detailPicks = (picks: IPickRecord[]) =>
		picks.map((pick) => ({
			...lookups.mon(pick.speciesId),
			megaEvolved: pick.megaEvolved,
			megaTurn: pick.megaTurn,
		}));
	return {
		...toMatchResponse(match, matchGames, lookups),
		opponentSheetFromReplay,
		sourceProposal,
		opponentTeam: opponentTeam.map(({ speciesId, item, ability, nature, evs, moves }) => ({
			mon: lookups.mon(speciesId),
			item,
			ability,
			nature,
			evs,
			moves,
		})),
		games: matchGames.map((game) => {
			const picks = lookups.picksOf(game.id);
			return {
				id: game.id,
				gameNumber: game.gameNumber,
				result: game.result,
				notes: game.notes,
				replayUrl: toReplayUrl(game),
				videoUrl: game.videoUrl,
				picks: detailPicks(picks.self),
				opponentPicks: detailPicks(picks.opponent),
			};
		}),
	};
};
