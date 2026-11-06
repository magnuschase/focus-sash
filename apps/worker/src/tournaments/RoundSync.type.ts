/**
 * What a sync did with a round imported before: nothing changed on Limitless, the match followed
 * Limitless (SYNC revision), or Limitless's version waits for the user who changed the round.
 */
export type RoundSync = 'UNCHANGED' | 'UPDATED' | 'TO_REVIEW';
