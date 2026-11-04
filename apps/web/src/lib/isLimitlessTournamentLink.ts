import { toLimitlessTournamentId } from '@/lib/toLimitlessTournamentId';

/** A Limitless tournament's link (any of its pages) or its id; the API reads it again. */
export const isLimitlessTournamentLink = (text: string) => toLimitlessTournamentId(text) !== null;
