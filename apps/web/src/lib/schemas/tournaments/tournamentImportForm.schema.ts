import { z } from 'zod';
import { isLimitlessTournamentLink } from '@/lib/isLimitlessTournamentLink';

/** Team select value that files the rounds under the team whose six the user's team sheet shows. */
export const MATCH_TEAM_BY_SHEET = 'match';

/** A Limitless tournament to import the user's rounds of, the team, the player and live sync. */
export const TournamentImportFormSchema = z.object({
	tournament: z
		.string()
		.refine(isLimitlessTournamentLink, 'Paste the tournament’s link from play.limitlesstcg.com'),
	teamId: z.string().min(1, 'Pick the team you played'),
	/** Empty: one of the user's Limitless names. */
	player: z.string().trim().max(100, 'At most 100 characters'),
	follow: z.boolean(),
});

export type TournamentImportFormValues = z.infer<typeof TournamentImportFormSchema>;
