/** "67%", or a dash when there is nothing to divide by. */
export const formatPercent = (value: number | null) =>
	value === null ? '—' : `${Math.round(value)}%`;
