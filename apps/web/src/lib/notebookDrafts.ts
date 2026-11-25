import type { MatchNotebookFormValues } from '@/lib/schemas/matches/matchNotebookForm.schema';

// The version in the key leaves drafts of an older form out.
const PREFIX = 'focus-sash:notebook-draft:v2:';

interface INotebookDraft {
	savedAt: string;
	values: MatchNotebookFormValues;
}

/**
 * Unsaved notebook forms kept in this browser. Storage can be missing or refuse (private windows,
 * blocked site data): drafts are a convenience, so failures are ignored.
 */
export const notebookDrafts = {
	read: (key: string): INotebookDraft | null => {
		try {
			const raw = window.localStorage.getItem(PREFIX + key);
			const draft = raw ? (JSON.parse(raw) as Partial<INotebookDraft>) : null;
			if (!draft?.savedAt || !draft.values || !Array.isArray(draft.values.games)) {
				return null;
			}
			// Drafts from before games had a video link have none.
			const games = draft.values.games.map((game) => ({
				...game,
				videoUrl: (game as { videoUrl?: string }).videoUrl ?? '',
			}));
			return { savedAt: draft.savedAt, values: { ...draft.values, games } };
		} catch {
			return null;
		}
	},
	write: (key: string, values: MatchNotebookFormValues) => {
		try {
			const draft: INotebookDraft = { savedAt: new Date().toISOString(), values };
			window.localStorage.setItem(PREFIX + key, JSON.stringify(draft));
		} catch {
			// Not kept: the form still works.
		}
	},
	remove: (key: string) => {
		try {
			window.localStorage.removeItem(PREFIX + key);
		} catch {
			// Nothing to remove.
		}
	},
};
