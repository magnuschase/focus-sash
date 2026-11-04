import { toId } from '../showdown/toId';

/** Our (Showdown's) species id of a Limitless Pokémon id, e.g. "rotom-wash" → "rotomwash". */
export const limitlessSpeciesId = (id: string) => toId(id);
