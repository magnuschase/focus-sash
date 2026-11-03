/** Turn on which each side mega evolved (one mega per side per game), from a battle log. */
export const findMegaTurns = (log: string): Record<'p1' | 'p2', number | null> => {
	const turns: Record<'p1' | 'p2', number | null> = { p1: null, p2: null };
	let turn = 0;
	log.split('\n').forEach((line) => {
		const [, kind, target] = line.split('|');
		if (kind === 'turn') {
			turn = Number(target);
		} else if (kind === '-mega' && turn > 0) {
			const side = target?.slice(0, 2);
			if ((side === 'p1' || side === 'p2') && turns[side] === null) {
				turns[side] = turn;
			}
		}
	});
	return turns;
};
