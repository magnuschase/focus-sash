import { fetchJson, type IFetchJsonOptions } from '../http/fetchJson';
import { limitlessApiUrl } from './limitlessApiUrl';
import { LimitlessTournamentListSchema } from './limitlessTournament.schema';

export interface ILimitlessTournamentsQuery {
	/** e.g. "M-C". */
	format?: string;
	limit?: number;
	page?: number;
}

/** Limitless's VGC tournaments, latest first (of one format when given). */
export const fetchLimitlessTournaments = (
	{ format, limit, page }: ILimitlessTournamentsQuery,
	options?: IFetchJsonOptions
) =>
	fetchJson(
		limitlessApiUrl('/tournaments', { game: 'VGC', format, limit, page }),
		LimitlessTournamentListSchema,
		options
	);
