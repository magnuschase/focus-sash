/** Replay links pasted into a textarea: one per line, or separated by spaces or commas. */
export const splitReplayLinks = (text: string) =>
	text
		.split(/[\s,]+/)
		.map((link) => link.trim())
		.filter(Boolean);
