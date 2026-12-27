const speciesOf = (name: string) => name.split('-')[0];

/**
 * Whether a mega ("Charizard-Mega-Y") is one of that Pokémon's. Formes count as their species: a
 * stone that has a mega for each forme names only the first ("Tatsugiri-Curly-Mega").
 */
export const isMegaOf = (mega: string, speciesName: string) =>
	speciesOf(mega) === speciesOf(speciesName);
