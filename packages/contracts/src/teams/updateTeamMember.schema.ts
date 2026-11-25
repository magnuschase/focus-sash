import { z } from 'zod';
import { NATURES } from '../dex/natures';
import { STAT_POINTS } from './statPoints';

const points = z.number().int().min(0).max(STAT_POINTS.perStat);

/** A change to one Pokémon of a team: its stat alignment, its Stat Points or both. */
export const UpdateTeamMemberSchema = z
	.strictObject({
		/** Stat alignment, e.g. "Adamant"; null for none. */
		nature: z
			.string()
			.refine((name) => NATURES.some((nature) => nature.name === name), 'Unknown nature')
			.nullable()
			.optional(),
		/** Stat Points of every stat, 0 where none. */
		evs: z
			.strictObject({ hp: points, atk: points, def: points, spa: points, spd: points, spe: points })
			.refine(
				(spread) =>
					Object.values(spread).reduce((total, value) => total + value, 0) <= STAT_POINTS.total,
				`At most ${STAT_POINTS.total} Stat Points in all`
			)
			.optional(),
	})
	.refine((input) => input.nature !== undefined || input.evs !== undefined, {
		message: 'Nothing to update',
	});

export type UpdateTeamMember = z.infer<typeof UpdateTeamMemberSchema>;
