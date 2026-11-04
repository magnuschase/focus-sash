/** "1 round", "8 rounds". */
export const formatRoundCount = (count: number) =>
	`${count.toLocaleString('en-US')} round${count === 1 ? '' : 's'}`;
