import { toId } from '../showdown/toId';

const REGIONS: Record<string, string> = {
	Alolan: 'alola',
	Galarian: 'galar',
	Hisuian: 'hisui',
	Paldean: 'paldea',
};

/** What Pokedata adds in brackets for the form a species id has no suffix for. */
const BASE_FORMS = new Set([
	'Male',
	'Unremarkable Form',
	'Family of Three',
	'Amped Form',
	'Midday Form',
	'Green Plumage',
]);

const REGIONAL_FORM = /^(\w+) Form(?: - (\w+) Breed)?$/;
const FORM_WORD = / (?:Forme?|Rotom|Plumage|Flower)$/;

const suffixOf = (form: string) => {
	if (BASE_FORMS.has(form)) {
		return '';
	}
	if (form === 'Female') {
		return 'f';
	}
	if (form === 'Family of Four') {
		return 'four';
	}
	const [, adjective = '', breed = ''] = REGIONAL_FORM.exec(form) ?? [];
	const region = REGIONS[adjective];
	return region ? `${region}${breed.toLowerCase()}` : toId(form.replace(FORM_WORD, ''));
};

/**
 * Our (Showdown's) species id of a Pokémon as Pokedata names it, e.g. "Rotom [Wash Rotom]" →
 * "rotomwash", "Tauros [Paldean Form - Aqua Breed]" → "taurospaldeaaqua", "Kommo-o" → "kommoo".
 */
export const pokedataSpeciesId = (name: string) => {
	const [, species = name, form] = /^(.*?) \[(.+)\]$/.exec(name.trim()) ?? [];
	return `${toId(species)}${form ? suffixOf(form) : ''}`;
};
