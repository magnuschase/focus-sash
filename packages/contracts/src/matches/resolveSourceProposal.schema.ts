import { z } from 'zod';

/** POST /matches/:id/source-proposal: take what Limitless says now, or keep the user's version. */
export const ResolveSourceProposalSchema = z.strictObject({ take: z.boolean() });

export type ResolveSourceProposal = z.infer<typeof ResolveSourceProposalSchema>;
