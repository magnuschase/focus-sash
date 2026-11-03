/** "1–3" or "≥ 1" next to the label when the field has bounds. */
export const rangeHint = (min?: number, max?: number) => {
	if (min !== undefined && max !== undefined) {
		return `${min}–${max}`;
	}
	if (min !== undefined) {
		return `≥ ${min}`;
	}
	return max !== undefined ? `≤ ${max}` : undefined;
};
