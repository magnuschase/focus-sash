import { fetchJson, type IFetchJsonOptions } from '../http/fetchJson';
import { limitlessApiUrl } from './limitlessApiUrl';
import { LimitlessDetailsSchema } from './limitlessDetails.schema';

export const fetchLimitlessDetails = (tournamentId: string, options?: IFetchJsonOptions) =>
	fetchJson(
		limitlessApiUrl(`/tournaments/${encodeURIComponent(tournamentId)}/details`),
		LimitlessDetailsSchema,
		options
	);
