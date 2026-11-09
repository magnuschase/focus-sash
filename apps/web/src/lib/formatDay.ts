/** A date without its time, for what only has a day, e.g. "Oct 31, 2026". */
export const formatDay = (iso: string) =>
	new Date(iso).toLocaleDateString([], { dateStyle: 'medium' });
