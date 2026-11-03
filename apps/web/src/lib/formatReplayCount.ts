/** "1 replay", "2,134 replays". */
export const formatReplayCount = (count: number) =>
	`${count.toLocaleString('en-US')} replay${count === 1 ? '' : 's'}`;
