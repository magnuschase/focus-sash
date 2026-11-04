'use client';

import { useCallback, useState } from 'react';

const PREFIX = 'focus-sash:planner-collapsed:v1:';

const read = (teamId: string): Set<string> => {
	try {
		const raw = window.localStorage.getItem(PREFIX + teamId);
		const ids: unknown = raw ? JSON.parse(raw) : [];
		return new Set(Array.isArray(ids) ? ids.filter((id) => typeof id === 'string') : []);
	} catch {
		return new Set();
	}
};

const write = (teamId: string, ids: Set<string>) => {
	try {
		window.localStorage.setItem(PREFIX + teamId, JSON.stringify([...ids]));
	} catch {
		// Not kept: every card starts open next time.
	}
};

/**
 * Which opposing teams of a team's planner are collapsed, remembered in this browser: a
 * convenience, so storage that is missing or refuses only means every card starts open.
 */
export const useCollapsedOpponents = (teamId: string) => {
	const [collapsed, setCollapsed] = useState(() => read(teamId));
	const update = useCallback(
		(next: Set<string>) => {
			setCollapsed(next);
			write(teamId, next);
		},
		[teamId]
	);
	return {
		isExpanded: (id: string) => !collapsed.has(id),
		toggle: (id: string) => {
			const next = new Set(collapsed);
			if (!next.delete(id)) {
				next.add(id);
			}
			update(next);
		},
		collapseAll: (ids: string[]) => update(new Set(ids)),
		expandAll: () => update(new Set()),
	};
};
