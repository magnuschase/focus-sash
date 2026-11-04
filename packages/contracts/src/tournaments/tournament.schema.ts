import { z } from 'zod';
import { createPageSchema } from '../common/pagination.schema';
import { TOURNAMENT_SOURCE } from './TournamentSource.enum';

/** A tournament the user imported, with how their run went. */
export const TournamentSchema = z.object({
	id: z.uuid(),
	source: z.enum(TOURNAMENT_SOURCE),
	/** Its id on the source. */
	externalId: z.string(),
	name: z.string(),
	url: z.string(),
	formatId: z.string(),
	startsAt: z.iso.datetime(),
	players: z.number().int(),
	organizer: z.string().nullable(),
	/** Every round was played; it cannot be followed any more. */
	finished: z.boolean(),
	entry: z.object({
		team: z.object({ id: z.uuid(), name: z.string() }),
		/** Their username on the source. */
		player: z.string(),
		playerName: z.string(),
		placing: z.number().int().nullable(),
		record: z.object({
			wins: z.number().int(),
			losses: z.number().int(),
			ties: z.number().int(),
		}),
		droppedRound: z.number().int().nullable(),
		followed: z.boolean(),
		syncedAt: z.iso.datetime().nullable(),
	}),
	/** Rounds imported as matches. */
	matches: z.number().int(),
});

export const TournamentPageSchema = createPageSchema(TournamentSchema);

export type Tournament = z.infer<typeof TournamentSchema>;
export type TournamentPage = z.infer<typeof TournamentPageSchema>;
