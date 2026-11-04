import { z } from 'zod';

/** A Pokémon of a VGC team sheet in the standings. */
export const LimitlessTeamMemberSchema = z.object({
	/** e.g. "rotom-wash", "indeedee-f": its Showdown id once dashes are dropped. */
	id: z.string().min(1),
	name: z.string(),
	item: z.string().nullable().optional().default(null),
	ability: z.string().nullable().optional().default(null),
	attacks: z.array(z.string()).nullable().optional().default([]),
	nature: z.string().nullable().optional().default(null),
});

/** A player of a tournament's standings (`GET /tournaments/{id}/standings`). */
export const LimitlessStandingSchema = z.object({
	/** The username that identifies the player, as in the pairings. */
	player: z.string().min(1),
	/** The name shown. */
	name: z.string(),
	placing: z.number().int().nullable().optional().default(null),
	record: z
		.object({ wins: z.number().int(), losses: z.number().int(), ties: z.number().int() })
		.default({ wins: 0, losses: 0, ties: 0 }),
	/** The team sheet; null when none was submitted (or for another game's decklist). */
	decklist: z.array(LimitlessTeamMemberSchema).nullable().optional().default(null).catch(null),
	/** The round they dropped in. */
	drop: z.number().int().nullable().optional().default(null),
});

export const LimitlessStandingsSchema = z.array(LimitlessStandingSchema);

export type LimitlessTeamMember = z.infer<typeof LimitlessTeamMemberSchema>;
export type LimitlessStanding = z.infer<typeof LimitlessStandingSchema>;
