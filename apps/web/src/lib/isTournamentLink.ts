import { isLimitlessTournamentLink } from '@/lib/isLimitlessTournamentLink';
import { isPokedataTournamentLink } from '@/lib/isPokedataTournamentLink';

/** A link (or a Limitless id) of a tournament that can be imported; the API reads it again. */
export const isTournamentLink = (text: string) =>
	isLimitlessTournamentLink(text) || isPokedataTournamentLink(text);
