type GameResult = 'WIN' | 'LOSS' | 'TIE' | null;

/** A Bo1 match takes its game's result; a Bo3 is decided by the first side to win two games. */
export const matchResult = (bestOf: number, results: GameResult[]): GameResult => {
	if (bestOf === 1) {
		return results[0] ?? null;
	}
	const wins = results.filter((result) => result === 'WIN').length;
	const losses = results.filter((result) => result === 'LOSS').length;
	if (wins >= 2) {
		return 'WIN';
	}
	return losses >= 2 ? 'LOSS' : null;
};
