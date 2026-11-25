import { HttpUrlSchema } from '@focus-sash/contracts';
import { z } from 'zod';
import { OpponentTeamFormSchema } from './opponentTeamForm.schema';

/** What one side brought to a game: four slots in order, and the one that mega evolved. */
const SideSchema = z
	.object({
		/** Lead, lead, back, back: species ids, empty where nothing was noted. */
		slots: z.array(z.string()).length(4),
		/** The Pokémon that mega evolved; empty for none. */
		mega: z.string(),
		/** Not on the form: the turn of that mega evolution as a replay recorded it. */
		megaTurn: z.number().int().nullable(),
	})
	.superRefine(({ slots, mega }, context) => {
		if (slots.some(Boolean) && !(slots[0] && slots[1])) {
			context.addIssue({ code: 'custom', message: 'Pick both leads' });
		}
		if (mega && !slots.includes(mega)) {
			context.addIssue({ code: 'custom', message: 'Only a Pokémon brought can mega evolve' });
		}
	});

const isPlayed = (game: {
	result: string;
	notes: string;
	videoUrl: string;
	self: { slots: string[] };
}) =>
	Boolean(
		game.result || game.notes.trim() || game.videoUrl.trim() || game.self.slots.some(Boolean)
	);

/**
 * The notebook form: a title and opponent, their six (each with its set), and three game panels;
 * a game with nothing noted is not played. The API checks the picks and the set again
 * (`INVALID_PICKS`, `SET_ALREADY_DECIDED`).
 */
export const MatchNotebookFormSchema = z.object({
	/** The round, the tournament or any label for the note; the API's `roundLabel`. */
	title: z.string().trim().max(100, 'At most 100 characters'),
	opponentName: z.string().trim().min(1, "Enter the opponent's name").max(100),
	bestOf: z.enum(['1', '3']),
	/** Not on the form: now for a new match, kept for an edit. */
	playedAt: z.string(),
	notes: z.string().max(20_000),
	opponentTeam: OpponentTeamFormSchema,
	games: z
		.array(
			z.object({
				/** The stored game an edit keeps; none for a new one. */
				id: z.string().optional(),
				/** Empty while it has none; a tie stays as it was imported but is not offered. */
				result: z.enum(['WIN', 'LOSS', 'TIE', '']),
				notes: z.string().max(10_000),
				/** A recording of the game, e.g. on YouTube, for a game without a replay; empty for none. */
				videoUrl: z
					.string()
					.trim()
					.refine(
						(link) => !link || HttpUrlSchema.safeParse(link).success,
						'Paste a link starting with https://'
					),
				self: SideSchema,
				opponent: SideSchema,
			})
		)
		.length(3)
		.superRefine((games, context) => {
			const firstUnplayed = games.findIndex((game) => !isPlayed(game));
			const laterPlayed = games.findIndex((game, index) => index > firstUnplayed && isPlayed(game));
			if (firstUnplayed !== -1 && laterPlayed !== -1) {
				context.addIssue({
					code: 'custom',
					path: [laterPlayed, 'result'],
					message: `Note game ${firstUnplayed + 1} first`,
				});
			}
		}),
});

export type MatchNotebookFormValues = z.infer<typeof MatchNotebookFormSchema>;
