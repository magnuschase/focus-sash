import { fetchJson, type IFetchJsonOptions } from '../http/fetchJson';
import { limitlessApiUrl } from './limitlessApiUrl';
import { LimitlessPairingsSchema } from './limitlessPairing.schema';

export const fetchLimitlessPairings = (tournamentId: string, options?: IFetchJsonOptions) =>
	fetchJson(
		limitlessApiUrl(`/tournaments/${encodeURIComponent(tournamentId)}/pairings`),
		LimitlessPairingsSchema,
		options
	);
