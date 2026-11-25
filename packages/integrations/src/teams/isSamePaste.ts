import { Teams } from '@pkmn/sets';

/** The paste in Showdown's export format, so two pastes compare by their sets, not their layout. */
const normalize = (text: string) => Teams.importTeam(text)?.export() ?? text.trim();

/**
 * Whether two pastes hold the same sets, however their lines are laid out (spacing, line endings,
 * the order of a set's lines).
 */
export const isSamePaste = (a: string, b: string) => normalize(a) === normalize(b);
