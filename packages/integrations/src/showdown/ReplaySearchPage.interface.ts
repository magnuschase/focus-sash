import type { ShowdownReplaySearchResult } from './replaySearch.schema';

export interface IReplaySearchPage {
	replays: ShowdownReplaySearchResult[];
	/** Pass as `before` to get the next (older) page; null on the last page. */
	nextBefore: number | null;
}
