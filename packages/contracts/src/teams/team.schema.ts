import { z } from 'zod';
import { createPageSchema } from '../common/pagination.schema';
import { StatSpreadSchema } from './statSpread.schema';

export const TeamMemberSchema = z.object({
	slot: z.number().int().min(1).max(6),
	species: z.object({
		id: z.string(),
		name: z.string(),
		spriteId: z.string(),
		types: z.array(z.string()),
		isMega: z.boolean(),
	}),
	nickname: z.string().nullable(),
	item: z.string().nullable(),
	/** Index into Showdown's item icon sheet; null without an item or for one the dex does not know. */
	itemSpriteNum: z.number().int().nullable(),
	ability: z.string().nullable(),
	nature: z.string().nullable(),
	evs: StatSpreadSchema.nullable(),
	ivs: StatSpreadSchema.nullable(),
	moves: z.array(z.string()).max(4),
});

export const TeamSchema = z.object({
	id: z.uuid(),
	name: z.string(),
	formatId: z.string(),
	pasteUrl: z.string().nullable(),
	/** The six in Showdown's export format, with every change made to their sets. */
	pasteText: z.string().nullable(),
	/** Whether the sets changed since the paste at `pasteUrl` (false without a link). */
	pasteChanged: z.boolean(),
	isActive: z.boolean(),
	archivedAt: z.iso.datetime().nullable(),
	createdAt: z.iso.datetime(),
	updatedAt: z.iso.datetime(),
	members: z.array(TeamMemberSchema),
});

export const TeamPageSchema = createPageSchema(TeamSchema);

export type TeamMember = z.infer<typeof TeamMemberSchema>;
export type Team = z.infer<typeof TeamSchema>;
export type TeamPage = z.infer<typeof TeamPageSchema>;
