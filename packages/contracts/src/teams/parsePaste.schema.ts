import { z } from 'zod';
import { PASTE_MAX_LENGTH } from './importTeam.schema';
import { StatSpreadSchema } from './statSpread.schema';

/** A paste to read without saving a team: a pokepast.es link or Showdown export text (exactly one). */
export const ParsePasteSchema = z
	.strictObject({
		pasteUrl: z.url().optional(),
		pasteText: z.string().trim().min(1).max(PASTE_MAX_LENGTH).optional(),
	})
	.refine((input) => Boolean(input.pasteUrl) !== Boolean(input.pasteText), {
		message: 'Provide either pasteUrl or pasteText',
		path: ['pasteText'],
	});

/** The team a paste holds, e.g. an opponent's open team sheet for match notes. */
export const ParsedPasteSchema = z.object({
	/** The pokepast.es title, when it has one. */
	title: z.string().nullable(),
	/** The pokepast.es author, when it names one. */
	author: z.string().nullable(),
	/** The pokepast.es notes, when it has some. */
	notes: z.string().nullable(),
	members: z.array(
		z.object({
			species: z.object({ id: z.string(), name: z.string(), spriteId: z.string() }),
			item: z.string().nullable(),
			ability: z.string().nullable(),
			nature: z.string().nullable(),
			evs: StatSpreadSchema.nullable(),
			moves: z.array(z.string()).max(4),
		})
	),
});

export type ParsePaste = z.infer<typeof ParsePasteSchema>;
export type ParsedPaste = z.infer<typeof ParsedPasteSchema>;
