import { fetchJson, type IFetchJsonOptions } from '../http/fetchJson';
import { limitlessApiUrl } from './limitlessApiUrl';
import { LimitlessStandingsSchema } from './limitlessStanding.schema';

export const fetchLimitlessStandings = (tournamentId: string, options?: IFetchJsonOptions) =>
	fetchJson(
		limitlessApiUrl(`/tournaments/${encodeURIComponent(tournamentId)}/standings`),
		LimitlessStandingsSchema,
		options
	);
