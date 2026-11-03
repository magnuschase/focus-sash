import type { MatchDetail } from '@focus-sash/contracts';
import type { MatchNotebookFormValues } from '@/lib/schemas/matches/matchNotebookForm.schema';

const SLOTS = 6;
const GAMES = 3;
const PICKS = 4;
const MOVES = 4;

type Picks = MatchDetail['games'][number]['picks'];

const toSide = (picks: Picks) => {
	const mega = picks.find((pick) => pick.megaEvolved);
	return {
		slots: Array.from({ length: PICKS }, (_, index) => picks[index]?.speciesId ?? ''),
		mega: mega?.speciesId ?? '',
		megaTurn: mega?.megaTurn ?? null,
	};
};

const emptyGame = (): MatchNotebookFormValues['games'][number] => ({
	result: '',
	notes: '',
	self: toSide([]),
	opponent: toSide([]),
});

/** The notebook form for a match: empty for a new one (a Bo3 played now), or the match's notes. */
export const toNotebookValues = (
	match: MatchDetail | null,
	now = new Date()
): MatchNotebookFormValues => ({
	title: match?.roundLabel ?? '',
	opponentName: match?.opponentName ?? '',
	bestOf: match?.bestOf === 1 ? '1' : '3',
	playedAt: match?.playedAt ?? now.toISOString(),
	notes: match?.notes ?? '',
	opponentTeam: Array.from({ length: SLOTS }, (_, slot) => {
		const member = match?.opponentTeam[slot];
		return {
			mon: member ? member.mon : null,
			item: member?.item ?? '',
			ability: member?.ability ?? '',
			nature: member?.nature ?? '',
			moves: Array.from({ length: MOVES }, (__, index) => member?.moves[index] ?? ''),
		};
	}),
	games: Array.from({ length: GAMES }, (_, index) => {
		const game = match?.games[index];
		return game
			? {
					id: game.id,
					result: game.result ?? '',
					notes: game.notes,
					self: toSide(game.picks),
					opponent: toSide(game.opponentPicks),
				}
			: emptyGame();
	}),
});
