import { appliesToFormat } from './appliesToFormat';

/** Whether some format has both of two archetypes, each restricted to its formats (none: every one). */
export const shareFormats = (formatIds: string[], others: string[]) =>
	!formatIds.length || formatIds.some((formatId) => appliesToFormat(others, formatId));
