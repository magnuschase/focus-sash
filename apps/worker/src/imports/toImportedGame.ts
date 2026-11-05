import { findBestOfSetId, findMegaTurns, parseShowteams, toId } from '@focus-sash/integrations';
import type { RawGame } from '@focus-sash/pasrs';
import type { IImportedGame, IImportedPick } from './ImportedGame.interface';

// The parser reports a mega as "<base>[-X|-Y]-Mega", e.g. "Charizard-Y-Mega".
const MEGA_SUFFIX = /(?:-[XY])?-Mega$/;

const toPicks = (used: string[], mega: string | undefined, megaTurn: number | null) => {
	const megaBase = mega?.replace(MEGA_SUFFIX, '');
	return used.map((name): IImportedPick => ({
		name,
		megaEvolved: name === megaBase,
		megaTurn: name === megaBase ? megaTurn : null,
	}));
};

/**
 * Looks at a parsed replay from the user's side. Showdown names are compared by their id ("Trainer
 * Red" = "trainerred"). Returns null when none of the user's names played in it.
 */
export const toImportedGame = (
	raw: RawGame,
	log: string,
	userNames: string[]
): IImportedGame | null => {
	const userIds = new Set(userNames.map(toId));
	let side: 1 | 2 | null = null;
	if (userIds.has(toId(raw.p1))) {
		side = 1;
	} else if (userIds.has(toId(raw.p2))) {
		side = 2;
	}
	if (side === null) {
		return null;
	}

	const megaTurns = findMegaTurns(log);
	const self = side === 1;
	const gameNumber = raw.bo3 && raw.gameNumber && raw.gameNumber <= 3 ? raw.gameNumber : 1;
	let result: IImportedGame['result'] = null;
	if (raw.winner !== undefined) {
		result = raw.winner === side ? 'WIN' : 'LOSS';
	}

	return {
		opponentName: self ? raw.p2 : raw.p1,
		result,
		bestOf: raw.bo3 ? 3 : 1,
		gameNumber,
		setId: raw.bo3 ? findBestOfSetId(log) : null,
		playedAt: new Date(raw.uploadtime * 1000),
		selfSix: self ? raw.team1 : raw.team2,
		opponentSix: self ? raw.team2 : raw.team1,
		opponentSheet: parseShowteams(log)[self ? 'p2' : 'p1'] ?? [],
		selfPicks: self
			? toPicks(raw.p1Used, raw.p1Mega, megaTurns.p1)
			: toPicks(raw.p2Used, raw.p2Mega, megaTurns.p2),
		opponentPicks: self
			? toPicks(raw.p2Used, raw.p2Mega, megaTurns.p2)
			: toPicks(raw.p1Used, raw.p1Mega, megaTurns.p1),
	};
};
