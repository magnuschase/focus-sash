import type { VsRecorderExport } from '@focus-sash/contracts';
import type { IReplayNotesPayload } from '@focus-sash/db';
import { parseReplayUrl, replayUrl } from '@focus-sash/integrations';

/** A replay link as replay imports store it, or null for a link that is not a Showdown replay. */
const toLink = (url: string) => {
	const ref = parseReplayUrl(url);
	return ref ? replayUrl(ref) : null;
};

/**
 * The replays of a VS Recorder export to import, each once, with the notes they bring: a replay's
 * own, and its Bo3 set's notes and tags. Links that are not Showdown replays are counted out.
 */
export const toReplayImport = ({ replays, matches }: VsRecorderExport) => {
	const urls = [
		...replays.map((replay) => replay.url),
		...matches.flatMap((set) => set.replayUrls),
	];
	const links = urls.map(toLink);
	const games = Object.fromEntries(
		replays.flatMap(({ url, notes }) => {
			const link = toLink(url);
			return link && notes?.trim() ? [[link, notes.trim()]] : [];
		})
	);
	const sets = matches.flatMap(({ replayUrls, notes, tags }) => {
		const setLinks = replayUrls.map(toLink).filter((link) => link !== null);
		return setLinks.length && (notes?.trim() || tags.length)
			? [{ urls: setLinks, notes: notes?.trim() ?? '', tags }]
			: [];
	});
	const notes: IReplayNotesPayload['notes'] | null =
		Object.keys(games).length || sets.length ? { games, sets } : null;
	return {
		urls: [...new Set(links.filter((link) => link !== null))],
		invalid: [...new Set(urls.filter((_, index) => links[index] === null))].length,
		notes,
	};
};
