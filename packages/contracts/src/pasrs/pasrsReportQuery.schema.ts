import { z } from 'zod';

export const PasrsReportQuerySchema = z.object({
	/** The report covers this team's imported Showdown games. */
	teamId: z.uuid(),
});

export type PasrsReportQuery = z.infer<typeof PasrsReportQuerySchema>;
