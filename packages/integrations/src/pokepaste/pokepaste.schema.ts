import { z } from 'zod';

/** pokepast.es/<id>/json */
export const PokepasteSchema = z.object({
	title: z.string().default(''),
	author: z.string().default(''),
	notes: z.string().default(''),
	paste: z.string(),
});

export type Pokepaste = z.infer<typeof PokepasteSchema>;
