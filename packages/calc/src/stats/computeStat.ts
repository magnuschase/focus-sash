import { NATURES } from '../dex/NATURES';
import type { BattleStat } from '../model/BattleStat.type';

const natureModifier = (nature: string, stat: BattleStat) => {
	const [raised, lowered] = NATURES[nature] ?? [];
	if (raised === stat) {
		return 1.1;
	}
	return lowered === stat ? 0.9 : 1;
};

/** A stat at level 50 with 31 IVs. */
export const computeStat = (base: number, statPoints: number, nature: string, stat: BattleStat) =>
	Math.floor(
		(Math.floor(((base * 2 + 31) * 50) / 100) + 5 + statPoints) * natureModifier(nature, stat)
	);
