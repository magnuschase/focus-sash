import { z } from 'zod';
import { MATCH_SOURCE } from '../matches/MatchSource.enum';
import { WinRecordSchema } from './winRecord.schema';

/** The team's record, as shown in its header. */
export const TeamOverviewSchema = z.object({
	games: WinRecordSchema,
	/** Bo1 games count as matches too. */
	matches: WinRecordSchema,
	/** Bo3 sets with a result. */
	bo3Sets: WinRecordSchema,
	/** Bo3 sets whose games so far decide nothing, e.g. only game 1 was imported. */
	unfinishedSets: z.number().int(),
	bo1Games: WinRecordSchema,
	lastPlayedAt: z.iso.datetime().nullable(),
	/** Games per source, e.g. Showdown replays and Champions notes. */
	sources: z.array(z.object({ source: z.enum(MATCH_SOURCE), games: z.number().int() })),
});

export type TeamOverview = z.infer<typeof TeamOverviewSchema>;
