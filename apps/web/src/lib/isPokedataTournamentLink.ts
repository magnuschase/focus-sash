import { toPokedataTournamentId } from '@/lib/toPokedataTournamentId';

/** A Pokedata tournament's link (the event or its Masters division); the API reads it again. */
export const isPokedataTournamentLink = (text: string) => toPokedataTournamentId(text) !== null;
