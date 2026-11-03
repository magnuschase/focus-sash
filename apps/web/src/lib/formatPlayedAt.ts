/** "3 Nov 2026, 18:31" in the viewer's locale. */
export const formatPlayedAt = (iso: string) =>
	new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
