/** Notes with one more line at the end. */
export const appendNoteLine = (notes: string, line: string) => {
	const kept = notes.trimEnd();
	return kept ? `${kept}\n${line}` : line;
};
