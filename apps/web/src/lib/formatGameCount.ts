/** "1 game", "2,134 games". */
export const formatGameCount = (count: number) =>
	`${count.toLocaleString('en-US')} game${count === 1 ? '' : 's'}`;
