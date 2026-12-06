import { POKEDEX } from '../dex/POKEDEX';

/** Species the app's dex names otherwise than this one. */
const ALIASES: Record<string, string> = {
	Gourgeist: 'Gourgeist-Average',
	Lycanroc: 'Lycanroc-Midday',
	Tatsugiri: 'Tatsugiri-Curly',
};

/** The species for a name from the app's dex, or null when Champions does not have it. */
export const findSpecies = (name: string) => {
	const straight = name.replace(/’/g, "'");
	const wanted = ALIASES[straight] ?? straight.replace(/-Mega(-[XYZ])?$/, '');
	if (POKEDEX[wanted] && !POKEDEX[wanted].isAlternateForme) {
		return wanted;
	}
	return Object.keys(POKEDEX).find((key) => POKEDEX[key]?.formes?.includes(wanted)) ?? null;
};
