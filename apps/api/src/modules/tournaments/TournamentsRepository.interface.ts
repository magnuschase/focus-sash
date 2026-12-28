import type { PlayerPlatform, TournamentSource, TournamentsQuery } from '@focus-sash/contracts';
import type { ITournamentPhase } from '@focus-sash/db';
import type { ITeamCandidate } from '@focus-sash/integrations';

/** A tournament with the user's entry of it and how many of its rounds they have as matches. */
export interface ITournamentRecord {
	id: string;
	source: TournamentSource;
	externalId: string;
	name: string;
	url: string;
	/** The format of the team they played it with. */
	formatId: string;
	startsAt: Date;
	players: number;
	organizer: string | null;
	finishedAt: Date | null;
	teamId: string;
	teamName: string;
	player: string;
	playerName: string;
	placing: number | null;
	wins: number;
	losses: number;
	ties: number;
	droppedRound: number | null;
	followed: boolean;
	entrySyncedAt: Date | null;
	matches: number;
}

export interface INewTournament {
	source: TournamentSource;
	externalId: string;
	name: string;
	formatId: string;
	startsAt: Date;
	players: number;
	organizer: string | null;
	url: string;
	phases: ITournamentPhase[];
}

export interface INewTournamentEntry {
	userId: string;
	tournamentId: string;
	teamId: string;
	player: string;
	playerName: string;
	placing: number | null;
	wins: number;
	losses: number;
	ties: number;
	droppedRound: number | null;
	/** Turns following on; an entry followed already stays followed. */
	follow: boolean;
}

export interface ITournamentsRepository {
	/** Our format of a Limitless format code, e.g. "M-C"; null for one we do not support. */
	findFormatByRegulation(regulation: string): Promise<string | null>;
	/** The regulation (Limitless's format code) of one of our formats in use. */
	findRegulation(formatId: string): Promise<string | null>;
	/** The names the user gave for themselves on a platform. */
	findPlayerNames(userId: string, platform: PlayerPlatform): Promise<string[]>;
	/** The format a tournament was stored with; null before anyone imported it. */
	findTournamentFormat(source: TournamentSource, externalId: string): Promise<string | null>;
	findTeam(
		userId: string,
		teamId: string
	): Promise<{ id: string; formatId: string; archivedAt: Date | null } | null>;
	findTeamCandidates(userId: string): Promise<ITeamCandidate[]>;
	findBaseSpecies(): Promise<Map<string, string>>;
	findSpecies(ids: string[]): Promise<Array<{ id: string; name: string; spriteId: string }>>;
	/** Stores the tournament (shared by every user) or refreshes it. Returns its id. */
	saveTournament(tournament: INewTournament): Promise<string>;
	saveEntry(entry: INewTournamentEntry): Promise<void>;
	findOne(userId: string, tournamentId: string): Promise<ITournamentRecord | null>;
	/** Latest first. */
	findPage(
		userId: string,
		query: TournamentsQuery
	): Promise<{ items: ITournamentRecord[]; total: number }>;
	/** Tournaments the user follows, leaving out `exceptTournamentId`. */
	countFollowed(userId: string, exceptTournamentId?: string): Promise<number>;
	setFollowed(userId: string, tournamentId: string, followed: boolean): Promise<void>;
	/** The user's tournaments among these ids on a source, by that id. */
	findImported(
		userId: string,
		source: TournamentSource,
		externalIds: string[]
	): Promise<Map<string, string>>;
}
