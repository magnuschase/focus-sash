import lockedItems from '../data/lockedItems.json';
import type { ICalcPokemon } from '../model/CalcPokemon.interface';

const LOCKED_ITEMS = lockedItems as Record<string, string>;
/** Formes whose names do not contain their species'. */
const NAMED_APART = [
	'Ultra Necrozma',
	'Mega Floette',
	'Mega Zygarde',
	'Mega Meowstic',
	'Mega Tatsugiri',
];

/** The item a forme cannot be without (a mega stone), or undefined. */
export const lockedItemOf = ({ species, forme }: Pick<ICalcPokemon, 'species' | 'forme'>) =>
	forme.includes(species) || NAMED_APART.includes(forme) ? LOCKED_ITEMS[forme] : undefined;
