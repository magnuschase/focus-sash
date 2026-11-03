import type { UpdateMatch } from '@focus-sash/contracts';
import {
	NOT_FINISHED,
	type MatchNotebookFormValues,
} from '@/lib/schemas/matches/matchNotebookForm.schema';
import { toLocalDateTime } from './toLocalDateTime';

/**
 * What the API takes from the notebook form: the filled slots of their six, results (none for a
 * game still being played) and the picks with a mega turn only on the mega evolution. Games keep
 * their id, so an edit keeps their replays.
 */
export const toMatchNotes = (
	values: MatchNotebookFormValues,
	/** The match's time before the edit: kept to the second when the minute shown is unchanged. */
	playedBefore?: string
): Omit<UpdateMatch, 'version'> => ({
	opponentName: values.opponentName.trim(),
	roundLabel: values.roundLabel.trim() || null,
	bestOf: values.bestOf === '1' ? 1 : 3,
	playedAt:
		playedBefore && toLocalDateTime(new Date(playedBefore)) === values.playedAt
			? playedBefore
			: new Date(values.playedAt).toISOString(),
	notes: values.notes,
	opponentTeam: values.opponentTeam.flatMap(({ mon, item, ability, nature, moves }) =>
		mon
			? [
					{
						speciesId: mon.speciesId,
						item: item.trim() || null,
						ability: ability.trim() || null,
						nature: nature.trim() || null,
						moves,
					},
				]
			: []
	),
	games: values.games.map((game) => {
		const picks = (list: typeof game.picks) =>
			list.map((pick) => ({ ...pick, megaTurn: pick.megaEvolved ? pick.megaTurn : null }));
		return {
			id: game.id,
			result: game.result === NOT_FINISHED ? null : game.result,
			notes: game.notes,
			picks: picks(game.picks),
			opponentPicks: picks(game.opponentPicks),
		};
	}),
});
