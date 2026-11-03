export const DEX_REPOSITORY = Symbol('DEX_REPOSITORY');
/** Function returning the species to sync; Showdown's pokedex in production, a fixture in tests. */
export const SPECIES_SOURCE = Symbol('SPECIES_SOURCE');
/** Function returning the held items to sync; Showdown's items.js in production, a fixture in tests. */
export const ITEMS_SOURCE = Symbol('ITEMS_SOURCE');
/** Function returning the moves to sync; Showdown's moves.json in production, a fixture in tests. */
export const MOVES_SOURCE = Symbol('MOVES_SOURCE');
