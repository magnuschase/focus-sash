/** Maximum HP at level 50 with 31 IVs (Champions has neither levels nor IVs to set). */
export const computeMaxHp = (base: number, statPoints: number) =>
	base === 1 ? 1 : Math.floor(((base * 2 + 31) * 50) / 100) + 50 + 10 + statPoints;
