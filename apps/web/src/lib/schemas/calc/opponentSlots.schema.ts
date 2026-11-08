import { POKEDEX } from '@focus-sash/calc';
import { z } from 'zod';
import { MAX_OPPONENT_SLOTS } from '@/lib/calc/MAX_OPPONENT_SLOTS';

const BattleStatsSchema = z.object({
	at: z.number(),
	df: z.number(),
	sa: z.number(),
	sd: z.number(),
	sp: z.number(),
});
const StatsSchema = BattleStatsSchema.extend({ hp: z.number() });

const MoveSchema = z.object({
	name: z.string(),
	bp: z.number(),
	type: z.string(),
	category: z.enum(['Physical', 'Special', 'Status']),
	isCrit: z.boolean(),
	hits: z.number(),
	isDouble: z.boolean(),
	timesAffected: z.number(),
	usedOppMoveIndex: z.number(),
});

/** What the browser kept is checked: the engine cannot take a Pokémon of an older shape. */
export const OpponentSlotsSchema = z
	.array(
		z.object({
			id: z.number(),
			pokemon: z.object({
				species: z.string().refine((species) => species in POKEDEX),
				forme: z.string().refine((forme) => forme in POKEDEX),
				type1: z.string(),
				type2: z.string(),
				weight: z.number(),
				base: StatsSchema,
				sps: StatsSchema,
				boosts: BattleStatsSchema,
				nature: z.string(),
				ability: z.string(),
				baseAbility: z.string(),
				abilityOn: z.boolean(),
				supremeOverlord: z.number(),
				rivalryGender: z.string(),
				item: z.string(),
				status: z.string(),
				toxicCounter: z.number(),
				currentHp: z.number(),
				moves: z.tuple([MoveSchema, MoveSchema, MoveSchema, MoveSchema]),
			}),
		})
	)
	.max(MAX_OPPONENT_SLOTS);
