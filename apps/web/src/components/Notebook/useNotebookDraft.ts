'use client';

import { useCallback, useEffect, useRef } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import { notebookDrafts } from '@/lib/notebookDrafts';
import type { MatchNotebookFormValues } from '@/lib/schemas/matches/matchNotebookForm.schema';

const SAVE_AFTER_MS = 400;

/**
 * Keeps the notebook's unsaved values in this browser under `key` (the team for a new match, the
 * match and its version for an edit) while the user types, so closing the dialog or the tab loses
 * nothing. `clear` drops the draft, e.g. once the match is saved or the user discards it.
 */
export const useNotebookDraft = (key: string, form: UseFormReturn<MatchNotebookFormValues>) => {
	const pending = useRef<MatchNotebookFormValues | null>(null);
	const timeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

	useEffect(() => {
		const flush = () => {
			if (pending.current) {
				notebookDrafts.write(key, pending.current);
				pending.current = null;
			}
		};
		const subscription = form.watch((values, { name }) => {
			// A reset (e.g. discarding the draft) names no field: it is not something to keep.
			if (!name) {
				return;
			}
			pending.current = values as MatchNotebookFormValues;
			clearTimeout(timeout.current);
			timeout.current = setTimeout(flush, SAVE_AFTER_MS);
		});
		return () => {
			subscription.unsubscribe();
			clearTimeout(timeout.current);
			flush();
		};
	}, [form, key]);

	const clear = useCallback(() => {
		clearTimeout(timeout.current);
		pending.current = null;
		notebookDrafts.remove(key);
	}, [key]);

	return { clear };
};
