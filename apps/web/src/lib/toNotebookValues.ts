import type { MatchDetail } from '@focus-sash/contracts';
import {
	NOT_FINISHED,
	type MatchNotebookFormValues,
} from '@/lib/schemas/matches/matchNotebookForm.schema';
import { newNotebookGame } from './newNotebookGame';
import { toLocalDateTime } from './toLocalDateTime';

const SLOTS = 6;

/** The notebook form for a match: empty for a new one (a Bo3 played now), or the match's notes. */
export const toNotebookValues = (
	match: MatchDetail | null,
	now = new Date()
): MatchNotebookFormValues => {
	const slots = Array.from({ length: SLOTS }, (_, slot) => {
		const member = match?.opponentTeam[slot];
		return {
			mon: member ? member.mon : null,
			item: member?.item ?? '',
			ability: member?.ability ?? '',
			nature: member?.nature ?? '',
			moves: member?.moves ?? [],
		};
	});
	if (!match) {
		return {
			opponentName: '',
			roundLabel: '',
			bestOf: '3',
			playedAt: toLocalDateTime(now),
			notes: '',
			opponentTeam: slots,
			games: [newNotebookGame()],
		};
	}
	const picks = (list: MatchDetail['games'][number]['picks']) =>
		list.map(({ speciesId, megaEvolved, megaTurn }) => ({ speciesId, megaEvolved, megaTurn }));
	return {
		opponentName: match.opponentName,
		roundLabel: match.roundLabel ?? '',
		bestOf: match.bestOf === 1 ? '1' : '3',
		playedAt: toLocalDateTime(new Date(match.playedAt)),
		notes: match.notes,
		opponentTeam: slots,
		games: match.games.map((game) => ({
			id: game.id,
			result: game.result ?? NOT_FINISHED,
			notes: game.notes,
			picks: picks(game.picks),
			opponentPicks: picks(game.opponentPicks),
		})),
	};
};
