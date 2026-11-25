import { z } from 'zod';
import { OpponentMemberInputSchema } from '../matches/opponentMemberInput.schema';
import { POKEPASTE_FIELD_MAX_LENGTH } from '../teams/uploadPokepaste.schema';

/**
 * An opposing team to upload to pokepast.es as the planner's editor holds it, saved or not: its
 * name becomes the paste's title, and the format of `teamId` its notes.
 */
export const UploadPlannedPasteSchema = z.strictObject({
	teamId: z.uuid(),
	name: z.string().trim().min(1).max(60),
	/** The uploader as pokepast.es shows them, e.g. their Showdown name. */
	author: z.string().trim().max(POKEPASTE_FIELD_MAX_LENGTH).optional(),
	opponentTeam: z.array(OpponentMemberInputSchema).min(1).max(6),
});

export type UploadPlannedPaste = z.infer<typeof UploadPlannedPasteSchema>;
