import { parseReplayUrl } from './parseReplayUrl';
import type { IReplayRef } from './ReplayRef.interface';

const TOKEN_SEPARATORS = /[\s,;"'`<>()[\]{}|]+/;
const TRAILING_PUNCTUATION = /[.!:]+$/;
/** A replay id on its own, e.g. "gen9championsvgc2026regmc-2412345678" (optionally server-prefixed). */
const BARE_REPLAY_ID = /^(?:[a-z0-9]+-)?gen\d[a-z0-9]*-\d+(?:-[a-z0-9]+pw)?$/i;

/**
 * Finds every Showdown replay in pasted text (a list of links, a chat log, a page of HTML), in the
 * order they appear. A replay is kept once; when it shows up with and without its password, the
 * link with the password wins.
 */
export const findReplayLinks = (text: string): IReplayRef[] => {
	const byId = new Map<string, IReplayRef>();
	text.split(TOKEN_SEPARATORS).forEach((token) => {
		const candidate = token.replace(TRAILING_PUNCTUATION, '');
		const looksLikeReplay =
			candidate.toLowerCase().includes('replay.pokemonshowdown.com/') ||
			BARE_REPLAY_ID.test(candidate);
		const ref = looksLikeReplay ? parseReplayUrl(candidate) : null;
		if (ref && (!byId.has(ref.id) || (ref.password && !byId.get(ref.id)?.password))) {
			byId.set(ref.id, ref);
		}
	});
	return [...byId.values()];
};
