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
	const match = set?.notes.trim() || null;
	const tags = set?.tags ?? [];
	return game || match || tags.length ? { game, match, tags } : null;
};
