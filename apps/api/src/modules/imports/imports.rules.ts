import { parseReplayUrl, replayUrl, type IReplayRef } from '@focus-sash/integrations';

export interface IParsedReplayLinks {
	/** Unique replays, in the order they were pasted. */
	refs: IReplayRef[];
	/** Positions of entries that are not Showdown replay links. */
	invalid: number[];
}

/** Reads pasted replay links; the same replay pasted twice (e.g. with and without `?p2`) is kept once. */
export const parseReplayLinks = (urls: string[]): IParsedReplayLinks => {
	const seen = new Set<string>();
	const refs: IReplayRef[] = [];
	const invalid: number[] = [];
	urls.forEach((url, index) => {
		const ref = parseReplayUrl(url);
		if (!ref) {
			invalid.push(index);
		} else if (!seen.has(ref.id)) {
			seen.add(ref.id);
			refs.push(ref);
		}
	});
	return { refs, invalid };
};

/** Canonical links stored in the job payload (private replays keep their password). */
export const toReplayLinks = (refs: IReplayRef[]) => refs.map(replayUrl);
