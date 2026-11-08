import pokedex from '../data/pokedex.json';
import type { IPokedexEntry } from '../model/PokedexEntry.interface';

export const POKEDEX = pokedex as unknown as Record<string, IPokedexEntry>;
