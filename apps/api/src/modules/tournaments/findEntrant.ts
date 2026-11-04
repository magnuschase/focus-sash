import type { LimitlessStanding } from '@focus-sash/integrations';

const normalize = (name: string) => name.trim().toLowerCase();

/**
 * The user in a tournament's standings: the player whose username or shown name is one of `names`
 * (the name they gave, or their Limitless names), whatever its case. Null when none played.
 */
export const findEntrant = (
	standings: LimitlessStanding[],
	names: string[]
): LimitlessStanding | null => {
	const wanted = new Set(names.map(normalize));
	return (
		standings.find((standing) => wanted.has(normalize(standing.player))) ??
		standings.find((standing) => wanted.has(normalize(standing.name))) ??
		null
	);
};
