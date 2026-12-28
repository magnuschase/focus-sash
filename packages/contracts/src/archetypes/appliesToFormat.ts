/**
 * Whether an archetype restricted to `formatIds` applies to a format; one restricted to none applies
 * to every format.
 */
export const appliesToFormat = (formatIds: string[], formatId: string) =>
	!formatIds.length || formatIds.includes(formatId);
