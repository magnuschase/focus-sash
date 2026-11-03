import { z } from 'zod';
import { BooleanQuerySchema } from '../common/booleanQuery.schema';
import { createPageSchema, PaginationQuerySchema } from '../common/pagination.schema';

export const ItemSchema = z.object({
	id: z.string(),
	name: z.string(),
	/** Index into Showdown's item icon sheet. */
	spriteNum: z.number().int(),
	/** For a mega stone: the mega form it unlocks, e.g. "Charizard-Mega-Y". */
	megaEvolvesTo: z.string().nullable(),
});

export const ItemsQuerySchema = PaginationQuerySchema.extend({
	q: z.string().trim().min(1).max(50).optional(),
	/** Only mega stones. */
	megaStone: BooleanQuerySchema.optional(),
	/** Only the items Pokémon Champions has. */
	champions: BooleanQuerySchema.optional(),
});

export const ItemPageSchema = createPageSchema(ItemSchema);

export type Item = z.infer<typeof ItemSchema>;
export type ItemsQuery = z.infer<typeof ItemsQuerySchema>;
export type ItemPage = z.infer<typeof ItemPageSchema>;
