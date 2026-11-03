/** A rating from a replay ("1261"); null for "?" (rated, no result yet) and "---" (unrated). */
export const parseElo = (value: string | undefined): number | null =>
	value && /^\d+$/.test(value) ? Number(value) : null;
