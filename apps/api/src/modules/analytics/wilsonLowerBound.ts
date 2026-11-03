/** z for a 95% confidence interval. */
const Z = 1.96;

/**
 * Lower bound of the Wilson score interval of a win rate (0–1): a ranking that does not let one
 * lucky game beat a long record (1 of 1 scores 0.21, 20 of 25 scores 0.61).
 */
export const wilsonLowerBound = (wins: number, games: number) => {
	if (games === 0) {
		return 0;
	}
	const rate = wins / games;
	const z2 = Z * Z;
	const centre = rate + z2 / (2 * games);
	const spread = Z * Math.sqrt((rate * (1 - rate) + z2 / (4 * games)) / games);
	return (centre - spread) / (1 + z2 / games);
};
