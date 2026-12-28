import type { ImportJobPayload } from '@focus-sash/db';
import type { IImportedNotes } from './ImportedNotes.interface';

/** The notes a link import brings for one of its replays, if any. */
export const notesForReplay = (
	payload: ImportJobPayload | null,
	url: string
): IImportedNotes | null => {
	if (!payload || !('notes' in payload)) {
		return null;
	}
	const game = payload.notes.games[url]?.trim() || null;
	const set = payload.notes.sets.find((candidate) => candidate.urls.includes(url));
	const match = set?.match;
	const notes: IImportedNotes = {
		game,
		match: set?.notes.trim() || null,
		tags: set?.tags ?? [],
		hiddenTags: set?.hiddenTags ?? [],
		roundLabel: set?.roundLabel?.trim() || null,
		opponentTeam: set?.opponentTeam ?? [],
		filed: match
			? { match, game: match.games.find((candidate) => candidate.url === url) ?? null }
			: null,
	};
	const brings =
		notes.game ||
		notes.match ||
		notes.roundLabel ||
		notes.tags.length ||
		notes.hiddenTags.length ||
		notes.opponentTeam.length ||
		notes.filed;
	return brings ? notes : null;
};
