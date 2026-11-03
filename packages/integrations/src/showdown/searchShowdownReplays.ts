import { fetchJson, type IFetchJsonOptions } from '../http/fetchJson';
import { ShowdownReplaySearchSchema } from './replaySearch.schema';
import type { IReplaySearchPage } from './ReplaySearchPage.interface';
import { SHOWDOWN_REPLAY_HOST } from './replayUrl';

const PAGE_SIZE = 50;

export interface IReplaySearchQuery {
	username: string;
	/** Showdown format id, e.g. "gen9championsvgc2026regmcbo3". */
	formatId: string;
	/** Unix seconds: only replays uploaded before this time. */
	before?: number;
}

/** One page (newest first) of a player's public replays in a format. */
export const searchShowdownReplays = async (
	{ username, formatId, before }: IReplaySearchQuery,
	options?: IFetchJsonOptions
): Promise<IReplaySearchPage> => {
	const params = new URLSearchParams({ user: username, format: formatId });
	if (before !== undefined) {
		params.set('before', String(before));
	}
	const results = await fetchJson(
		`${SHOWDOWN_REPLAY_HOST}/search.json?${params.toString()}`,
		ShowdownReplaySearchSchema,
		options
	);
	const replays = results.slice(0, PAGE_SIZE);
	const last = replays.at(-1);
	return {
		replays,
		nextBefore: results.length > PAGE_SIZE && last ? last.uploadtime : null,
	};
};
