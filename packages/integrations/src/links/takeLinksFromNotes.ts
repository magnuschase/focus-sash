import type { INotedLink } from './NotedLink.interface';
import type { ITakenLinks } from './TakenLinks.interface';

const LINK = /https?:\/\/[^\s<>"]+/g;
const TRAILING_PUNCTUATION = /[.,;:!?]+$/;
/** List bullets and separators around a link and its note, e.g. "- <link> - note" or "note: <link>." */
const EDGE_SEPARATORS = /^[\s\-–—*•:|]+|[\s\-–—*•:|.,;]+$/g;
const MAX_NOTE_LENGTH = 200;

/** A link as written in text, without the punctuation or closing bracket that follows it. */
const cleanLink = (match: string) => {
	const link = match.replace(TRAILING_PUNCTUATION, '');
	return link.endsWith(')') && !link.includes('(') ? link.slice(0, -1) : link;
};

/** The rest of a link's line as its note: "- <link> (only if they lead X)" gives "only if they lead X". */
const noteOf = (rest: string) => {
	const note = rest.replace(/\s+/g, ' ').replace(EDGE_SEPARATORS, '');
	const unwrapped = /^\((.*)\)$/.exec(note)?.[1] ?? note;
	return unwrapped.trim().slice(0, MAX_NOTE_LENGTH);
};

/**
 * Takes the links out of notes written before plans had links of their own: each line with links
 * gives them, with the rest of the line as their note, and leaves the notes. So does a heading
 * ("Replays:") all of whose lines were links. At most `room` links are taken; lines beyond stay.
 */
export const takeLinksFromNotes = (notes: string, room: number): ITakenLinks => {
	const lines = notes.split('\n');
	const links: INotedLink[] = [];
	const taken = lines.map((line) => {
		const found = [...line.matchAll(LINK)].map(([match]) => cleanLink(match));
		if (!found.length || links.length + found.length > room) {
			return false;
		}
		const note = noteOf(found.reduce((rest, link) => rest.replace(link, ' '), line));
		links.push(...found.map((url) => ({ url, note })));
		return true;
	});
	lines.forEach((line, index) => {
		if (taken[index] || !line.trim().endsWith(':')) {
			return;
		}
		const end = lines.findIndex((next, at) => at > index && !next.trim());
		const section = taken.slice(index + 1, end === -1 ? undefined : end);
		taken[index] = section.length > 0 && section.every(Boolean);
	});
	return {
		notes: lines
			.filter((_, index) => !taken[index])
			.join('\n')
			.replace(/\n{3,}/g, '\n\n')
			.trim(),
		links,
	};
};
