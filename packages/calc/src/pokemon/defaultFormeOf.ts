import megaStones from '../data/megaStones.json';
import { POKEDEX } from '../dex/POKEDEX';
import type { ICalcSet } from '../model/CalcSet.interface';

const MEGA_STONE_USERS = megaStones as Record<string, string | string[]>;

const formeIndexOf = (species: string, item: string) => {
	if (species === 'Palafin' || species === 'Terapagos') {
		return 1;
	}
	if (!MEGA_STONE_USERS[item]?.includes(species)) {
		return 0;
	}
	const isSecondStone = item.includes('ite Y') || item.includes('ite Z') || item === 'Zygardite';
	return isSecondStone ? 2 : 1;
};

/** The forme a set starts in: its mega when it holds the stone. */
export const defaultFormeOf = (species: string, set: ICalcSet | null) => {
	const formes = POKEDEX[species]?.formes;
	return formes?.[formeIndexOf(species, set?.item ?? '')] ?? species;
};
