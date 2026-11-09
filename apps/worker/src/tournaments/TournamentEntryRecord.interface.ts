import type { TournamentSource } from '@focus-sash/contracts';

/** A user's entry of a tournament, with what a sync needs of the tournament. */
export interface ITournamentEntryRecord {
	userId: string;
	tournamentId: string;
	source: TournamentSource;
	externalId: string;
	name: string;
	formatId: string;
	startsAt: Date;
	finishedAt: Date | null;
	teamId: string;
	/** The user's identifying name in it. */
	player: string;
	followed: boolean;
}
