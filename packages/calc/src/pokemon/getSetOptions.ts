import { POKEDEX } from '../dex/POKEDEX';
import { SETS } from '../dex/SETS';

export const BLANK_SET = 'Blank Set';

export interface ISetOption {
	value: string;
	label: string;
	species: string;
	setName: string;
}

const optionOf = (species: string, setName: string): ISetOption => {
	const label = `${species} (${setName})`;
	return { value: label, label, species, setName };
};

/** Every sample set by species, then the species blank. */
export const getSetOptions = (): ISetOption[] =>
	Object.keys(POKEDEX)
		.filter((species) => !POKEDEX[species]?.isAlternateForme)
		.sort()
		.flatMap((species) => [
			...Object.keys(SETS[species] ?? {}).map((setName) => optionOf(species, setName)),
			optionOf(species, BLANK_SET),
		]);
