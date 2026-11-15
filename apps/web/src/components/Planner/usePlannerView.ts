'use client';

import { useCallback, useSyncExternalStore } from 'react';
import { PLANNER_VIEW, type PlannerView } from './PlannerView.enum';

const KEY = 'focus-sash:planner-view:v1';
const CHANGED = 'focus-sash:planner-view-changed';

/** What the user chose when the browser refuses storage, until the page is left. */
let unstored: PlannerView | null = null;

const isView = (value: unknown): value is PlannerView =>
	Object.values(PLANNER_VIEW).some((view) => view === value);

const read = (): PlannerView => {
	try {
		const stored = window.localStorage.getItem(KEY);
		return isView(stored) ? stored : (unstored ?? PLANNER_VIEW.Teams);
	} catch {
		return unstored ?? PLANNER_VIEW.Teams;
	}
};

const subscribe = (onChange: () => void) => {
	window.addEventListener('storage', onChange);
	window.addEventListener(CHANGED, onChange);
	return () => {
		window.removeEventListener('storage', onChange);
		window.removeEventListener(CHANGED, onChange);
	};
};

// The server cannot read the browser's choice: the page starts on the teams.
const getServerSnapshot = (): PlannerView => PLANNER_VIEW.Teams;

/**
 * How the matchup planner shows its teams, remembered in this browser: a convenience, so without
 * storage the choice lasts until the user leaves, and the planner starts on the teams.
 */
export const usePlannerView = () => {
	const view = useSyncExternalStore(subscribe, read, getServerSnapshot);
	const setView = useCallback((next: PlannerView) => {
		unstored = next;
		try {
			window.localStorage.setItem(KEY, next);
		} catch {
			// Kept in `unstored` until the page is left.
		}
		window.dispatchEvent(new Event(CHANGED));
	}, []);
	return [view, setView] as const;
};
