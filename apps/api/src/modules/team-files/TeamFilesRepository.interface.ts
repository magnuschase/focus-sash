import type {
	IArchetypeGroupRule,
	MatchResult,
	MatchSource,
	PaletteColor,
	PlannedOpponentSource,
	PlayerPlatform,
	StatSpreadValues,
	TournamentSource,
} from '@focus-sash/contracts';
import type { ISourceState, ITournamentPhase } from '@focus-sash/db';

export interface IFileTeamRecord {
	id: string;
	name: string;
	formatId: string;
	pasteUrl: string | null;
	pasteText: string | null;
	archivedAt: Date | null;
}

export interface IFileSetRecord {
	speciesId: string;
	item: string | null;
	ability: string | null;
	nature: string | null;
	evs: StatSpreadValues | null;
	moves: string[];
}

export interface IFilePickRecord {
	speciesId: string;
	megaEvolved: boolean;
	megaTurn: number | null;
}

/** A match filed under the team, with everything noted about it. */
export interface IFileMatchRecord {
	id: string;
	source: MatchSource;
	opponentName: string;
	roundLabel: string | null;
	bestOf: number;
	playedAt: Date;
	notes: string;
	filedByUser: boolean;
	opponentTeam: IFileSetRecord[];
	games: Array<{
		gameNumber: number;
		result: MatchResult | null;
		playedAt: Date | null;
		notes: string;
		videoUrl: string | null;
		reviewedAt: Date | null;
		replay: { id: string; password: string | null } | null;
		picks: IFilePickRecord[];
		opponentPicks: IFilePickRecord[];
	}>;
	/** Tags given by hand. */
	tags: Array<{ name: string; hidden: boolean }>;
	tournament: { externalId: string; roundKey: string } | null;
	/** What the tournament's site said of it last. */
	sourceState: ISourceState | null;
}

export interface IFileTournamentRecord {
	source: TournamentSource;
	externalId: string;
	name: string;
	startsAt: Date;
	players: number;
	organizer: string | null;
	phases: ITournamentPhase[];
	finishedAt: Date | null;
	/** The user's entry with the team; null for a tournament only its matches point at. */
	entry: {
		player: string;
		playerName: string;
		placing: number | null;
		wins: number;
		losses: number;
		ties: number;
		droppedRound: number | null;
	} | null;
}

export interface IFileArchetypeRecord {
	name: string;
	description: string;
	/** The formats it is restricted to; none when it applies to every format. */
	formatIds: string[];
	color: PaletteColor | null;
	tagThreshold: number | null;
	groups: IArchetypeGroupRule[];
}

export interface IFilePlannedRecord {
	name: string;
	notes: string;
	color: PaletteColor | null;
	source: PlannedOpponentSource;
	pasteUrl: string | null;
	sourceMatchId: string | null;
	opponentTeam: IFileSetRecord[];
	plans: Array<{
		leads: string[];
		back: string[];
		notes: string;
		links: Array<{ url: string; note: string }>;
	}>;
	/** Tags given by hand, by archetype name; `hidden` for one the user took off. */
	tags: Array<{ name: string; hidden: boolean }>;
}

export interface ITeamFilesRepository {
	findTeam(userId: string, teamId: string): Promise<IFileTeamRecord | null>;
	findAliases(userId: string): Promise<Array<{ platform: PlayerPlatform; handle: string }>>;
	/** The user's own archetypes that apply to the format (not the presets), by name. */
	findOwnArchetypes(userId: string, formatId: string): Promise<IFileArchetypeRecord[]>;
	/** Every match filed under the team, oldest first. */
	findMatches(userId: string, teamId: string): Promise<IFileMatchRecord[]>;
	/** The tournaments the team's matches come from or the user entered with it. */
	findTournaments(userId: string, teamId: string): Promise<IFileTournamentRecord[]>;
	/** The team's planned opponents, in the planner's order. */
	findPlannedOpponents(teamId: string): Promise<IFilePlannedRecord[]>;
	/**
	 * The names of the archetypes that apply to the format (presets and the user's own), lower case.
	 */
	findArchetypeNames(userId: string, formatId: string): Promise<Set<string>>;
	/** The formats each of the user's own archetypes of these names is restricted to, by lower case name. */
	findOwnArchetypeFormats(userId: string, names: string[]): Promise<Map<string, string[][]>>;
	/** Of the formats, those there are. */
	findKnownFormats(formatIds: string[]): Promise<Set<string>>;
	/** The names of the team's planned opponents, lower case. */
	findPlannedNames(teamId: string): Promise<Set<string>>;
	/**
	 * Tags a planned opponent by hand from a file, by archetype name; a name the format has no
	 * archetype of becomes a tag given by hand only.
	 */
	tagPlannedOpponent(
		planned: { id: string; userId: string; formatId: string },
		tags: Array<{ name: string; hidden: boolean }>
	): Promise<void>;
	setTeamPasteUrl(teamId: string, pasteUrl: string): Promise<void>;
	/**
	 * The tournament's id, storing it from the file when the app does not know it yet (a known one
	 * keeps what its source said). Its link is the source's, whatever the file says.
	 */
	saveTournament(
		tournament: Omit<IFileTournamentRecord, 'entry'> & { formatId: string }
	): Promise<string>;
	/** Stores the user's entry with the team unless they have one for the tournament. */
	saveEntry(
		userId: string,
		tournamentId: string,
		teamId: string,
		entry: NonNullable<IFileTournamentRecord['entry']>
	): Promise<void>;
}
