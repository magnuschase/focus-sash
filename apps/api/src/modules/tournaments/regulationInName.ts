/**
 * The one of our regulations a tournament's name gives: "M-D" for "Friday Night M-D" and "Cup (Reg
 * MD)". Null when it gives none, or several.
 */
export const regulationInName = (name: string, regulations: string[]): string | null => {
	const given = regulations.filter((regulation) =>
		new RegExp(`(?<![\\p{L}\\p{N}])${regulation.replace('-', '-?')}(?![\\p{L}\\p{N}])`, 'iu').test(
			name
		)
	);
	return given.length === 1 ? (given[0] ?? null) : null;
};
