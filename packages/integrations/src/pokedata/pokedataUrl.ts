const STANDINGS = 'https://www.pokedata.ovh/standings2';

/** The address of a path of Pokedata's standings, e.g. "/RosterData/1000080.json". */
export const pokedataUrl = (path: string) => `${STANDINGS}${path}`;
