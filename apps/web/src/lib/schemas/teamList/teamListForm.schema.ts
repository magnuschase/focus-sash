import { z } from 'zod';
import { AGE_DIVISION } from '@/lib/teamList/AgeDivision.enum';
import { TEAM_LIST_PAGES } from '@/lib/teamList/TeamListPages.enum';

export const TEAM_LIST_FIELD_MAX_LENGTH = 40;

const text = z.string().trim().max(TEAM_LIST_FIELD_MAX_LENGTH, 'At most 40 characters');

/** The player's details on the team list. Each may stay empty, to write in by hand. */
export const TeamListPlayerSchema = z.object({
	playerName: text,
	trainerName: text,
	switchName: text,
	playerId: text.regex(/^\d*$/, 'Only digits'),
	/** As a date input has it: 2000-12-31, or empty. */
	birthDate: z.union([z.literal(''), z.iso.date('Not a date')]),
	supportId: text,
	division: z.enum(AGE_DIVISION),
});

export const TeamListFormSchema = TeamListPlayerSchema.extend({
	battleTeam: text,
	pages: z.enum(TEAM_LIST_PAGES),
});

export type TeamListPlayer = z.infer<typeof TeamListPlayerSchema>;
export type TeamListFormValues = z.infer<typeof TeamListFormSchema>;
