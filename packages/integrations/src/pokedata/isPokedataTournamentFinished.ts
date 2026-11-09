const DAY_MS = 24 * 60 * 60_000;

/**
 * Whether a tournament is over. Pokedata does not say, so it counts as over a day and a half after
 * noon UTC of its last day, when even a late final on the other side of the world has been played.
 */
export const isPokedataTournamentFinished = (endsAt: Date, now: Date) =>
	now.getTime() >= endsAt.getTime() + 1.5 * DAY_MS;
