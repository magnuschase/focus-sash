import type { PokemonType } from './PokemonType.type';
import { TYPE_ICONS } from './typeIcons';

/** Species types come from the API as plain strings (Showdown spelling, e.g. "Steel"). */
export const isPokemonType = (type: string): type is PokemonType => Object.hasOwn(TYPE_ICONS, type);
