import type { UpdateMatch } from '@focus-sash/contracts';
import type { MatchNotebookFormValues } from '@/lib/schemas/matches/matchNotebookForm.schema';

type Game = MatchNotebookFormValues['games'][number];

const toPicks = ({ slots, mega, megaTurn }: Game['self']) =>
	slots.filter(Boolean).map((speciesId) => ({
		speciesId,
		megaEvolved: speciesId === mega,
		megaTurn: speciesId === mega ? megaTurn : null,
	}));

const isPlayed = (game: Game) =>
	Boolean(game.result || game.notes.trim() || game.self.slots.some(Boolean));

/**
 * What the API takes from the notebook form: the filled slots of their six, and the games up to the
 * last one noted (one for a Bo1), each with its picks in slot order and its mega evolution. Games
 * keep their id, so an edit keeps their replays.
 */
export const toMatchNotes = (values: MatchNotebookFormValues): Omit<UpdateMatch, 'version'> => {
	const panels = values.bestOf === '1' ? values.games.slice(0, 1) : values.games;
	const played = panels.reduce((last, game, index) => (isPlayed(game) ? index + 1 : last), 0);
	return {
		opponentName: values.opponentName.trim(),
		roundLabel: values.title.trim() || null,
		bestOf: values.bestOf === '1' ? 1 : 3,
		playedAt: values.playedAt,
		notes: values.notes,
		opponentTeam: values.opponentTeam.flatMap(({ mon, item, ability, nature, moves }) =>
			mon
				? [
						{
							speciesId: mon.speciesId,
							item: item || null,
							ability: ability || null,
							nature: nature || null,
							moves: moves.filter(Boolean),
						},
					]
				: []
		),
		// A match has at least its first game, even with nothing noted on it yet.
		games: panels.slice(0, Math.max(played, 1)).map((game) => ({
			id: game.id,
			result: game.result || null,
			notes: game.notes,
			picks: toPicks(game.self),
			opponentPicks: toPicks(game.opponent),
		})),
	};
};
