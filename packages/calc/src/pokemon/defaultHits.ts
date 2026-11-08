import type { IMoveData } from '../model/MoveData.interface';

/** How many hits to assume of a move with a range of them. */
export const defaultHits = (range: IMoveData['hitRange'], ability: string, item: string) => {
	if (!Array.isArray(range) || range.length !== 2) {
		return 1;
	}
	const [low, high] = range as [number, number];
	if (low === 2 && high === 5) {
		if (ability === 'Skill Link') {
			return 5;
		}
		return item === 'Loaded Dice' ? 4 : 3;
	}
	if (low === 1 && high === 2) {
		return 1;
	}
	return low === 1 && high === 6 ? 4 : high;
};
