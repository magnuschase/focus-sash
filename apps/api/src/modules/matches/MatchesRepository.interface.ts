import type {
	GamesQuery,
	MatchesQuery,
	MatchNotes,
	MatchSource,
	PaletteColor,
	StatSpreadValues,
	UpdateMatch,
} from '@focus-sash/contracts';
import type { games, IMatchSnapshot, ISourceState, matches } from '@focus-sash/db';
import type { ISheetNames, ITeamCandidate } from '@focus-sash/integrations';
import type { RawGame } from '@focus-sash/pasrs';
import type { IBattleNamedMember } from '../../common/showdown/createBattleNameLookup';

export type MatchRecord = typeof matches.$inferSelect;

export interface IGameRecord {
	id: string;
	matchId: string;
	gameNumber: number;
	result: (typeof games.$inferSelect)['result'];
	/** The game's own time, or else its match's. */
	playedAt: Date;
	notes: string;
	/** A recording of it the user linked, e.g. on YouTube. */
	videoUrl: string | null;
	/** When the user marked it as reviewed. */
	reviewedAt: Date | null;
	source: MatchRecord['source'];
	opponentName: string;
	bestOf: number;
	replay: {
		id: string;
		password: string | null;
		raw: Pick<RawGame, 'p1' | 'p2' | 'elo'>;
	} | null;
}

export interface IPickRecord {
	gameId: string;
	side: 'SELF' | 'OPPONENT';
	order: number;
	speciesId: string;
	megaEvolved: boolean;
	megaTurn: number | null;
}

/** A member of a match's opponent six, with what is known of its set. */
export interface IOpponentMemberRecord {
	slot: number;
	speciesId: string;
	item: string | null;
	ability: string | null;
	nature: string | null;
	evs: StatSpreadValues | null;
	moves: string[];
}

/** An imported Showdown match with the replay of its first game, which shows the user's six. */
export interface IImportedMatchRecord {
	matchId: string;
	teamId: string;
	/** The user moved or kept the match there themselves. */
	filedByUser: boolean;
	formatId: string;
	opponentName: string;
	raw: Pick<RawGame, 'p1' | 'p2' | 'team1' | 'team2'>;
}

/** A game of a Bo3 set, by the set's Showdown id. */
export interface ISetGameRecord {
	matchId: string;
	createdAt: Date;
	gameNumber: number;
	setId: string;
}

/** A team member with what tells its moves apart in a replay. */
export interface ITeamMemberMoves extends IBattleNamedMember {
	slot: number;
	speciesId: string;
	speciesName: string;
	spriteId: string;
	/** The four moves of the paste. */
	moves: string[];
}

/** The move counts of one of the team's replay games. */
export interface IGameMovesRecord {
	gameId: string;
	opponentName: string;
	raw: Pick<RawGame, 'p1' | 'p2' | 'p1Moves' | 'p2Moves'>;
}

/** Restricts a list to some matches or games and/or leaves some matches out. */
export interface IListRestriction {
	matchIds?: string[];
	gameIds?: string[];
	excludeMatchIds?: string[];
}

/** A match noted by hand, with everything to store for it. */
export interface INewMatchRecord {
	userId: string;
	teamId: string;
	formatId: string;
	notes: MatchNotes;
	/** What a match brought from a file keeps; a note by hand has none of it. */
	imported?: IImportedMatchDetails;
}

/** What a match brought from a team file keeps besides its notes. */
export interface IImportedMatchDetails {
	source: MatchSource;
	/** The tournament round it comes from. */
	tournament: { id: string; roundKey: string } | null;
	/** What the tournament's site said of it last, its result included. */
	sourceState: ISourceState | null;
	filedByUser: boolean;
	/** Each game's time, in order; null where it has none of its own. */
	gamePlayedAt: Array<Date | null>;
	/** When each game was marked as reviewed, in order. */
	gameReviewedAt: Array<Date | null>;
	/** Tags given by hand, by name; `hidden` for one taken off. */
	tags: Array<{ name: string; hidden: boolean }>;
}

/** An archetype a match is tagged with. */
export interface IMatchTagRecord {
	archetypeId: string;
	name: string;
	color: PaletteColor | null;
	assignedBy: 'AUTO' | 'USER';
	score: number | null;
}

/** A stored revision of a match. */
export interface IRevisionRecord {
	revision: number;
	source: 'USER' | 'IMPORT' | 'SYNC';
	createdAt: Date;
	snapshot: IMatchSnapshot;
}

export interface IMatchesRepository {
	isOwnTeam(userId: string, teamId: string): Promise<boolean>;
	/** The team's matches (every team's without one), newest first, within `only`. */
	findMatchPage(
		userId: string,
		query: MatchesQuery,
		only: IListRestriction
	): Promise<{ items: MatchRecord[]; total: number }>;
	/** The team's games, newest first, within `only`. */
	findGamePage(
		userId: string,
		query: GamesQuery,
		only: IListRestriction
	): Promise<{ items: IGameRecord[]; total: number }>;
	findMembers(teamId: string): Promise<ITeamMemberMoves[]>;
	/** Move counts of the team's replay games (of `gameIds` when given). */
	findGameMoves(userId: string, teamId: string, gameIds?: string[]): Promise<IGameMovesRecord[]>;
	/** Games of the matches, in game order. */
	findGamesOfMatches(matchIds: string[]): Promise<IGameRecord[]>;
	findPicks(gameIds: string[]): Promise<IPickRecord[]>;
	/** Species ids of the matches' opponent sixes, in slot order. */
	findOpponentSixes(matchIds: string[]): Promise<Map<string, string[]>>;
	findSpecies(ids: string[]): Promise<Array<{ id: string; name: string; spriteId: string }>>;
	findShowdownNames(userId: string): Promise<string[]>;
	/** The user's imported Showdown matches (of one team when given). */
	findImportedMatches(userId: string, teamId?: string): Promise<IImportedMatchRecord[]>;
	findTeamCandidates(userId: string): Promise<ITeamCandidate[]>;
	/** Base species id of every species, e.g. "urshifurapidstrike" → "urshifu". */
	findBaseSpecies(): Promise<Map<string, string>>;
	/**
	 * Moves each match to its team in one transaction, storing a USER revision for each;
	 * `filedByUser` when the user picked the team (sorting by team preview does not).
	 */
	moveMatches(
		moves: Array<{ matchId: string; teamId: string }>,
		authorId: string,
		filedByUser: boolean
	): Promise<void>;
	/** Marks the matches as filed by the user in one transaction, storing a USER revision for each. */
	keepMatches(matchIds: string[], authorId: string): Promise<void>;
	/** Every game of the user's that belongs to a Bo3 set. */
	findSetGames(userId: string): Promise<ISetGameRecord[]>;
	/**
	 * Moves the other matches' games into `keepId` and deletes them, then recomputes the kept match
	 * and stores a USER revision, all in one transaction.
	 */
	mergeMatches(keepId: string, otherIds: string[], authorId: string): Promise<void>;
	/** The user's team, or null when it does not exist or belongs to someone else. */
	findTeam(
		userId: string,
		teamId: string
	): Promise<{ formatId: string; archivedAt: Date | null } | null>;
	/** Those of the matches that are the user's. */
	findOwnMatches(
		userId: string,
		matchIds: string[]
	): Promise<
		Array<{ id: string; teamId: string; formatId: string; filedByUser: boolean; version: number }>
	>;
	/**
	 * Stores a match noted by hand with its opponent six, games and picks, and its first revision
	 * (USER), in one transaction. Returns its id.
	 */
	/**
	 * Stores a match with its games and picks, tagged and with its first revision (USER by the
	 * author; IMPORT for one brought from a file). Null when the user has that Limitless round.
	 */
	createMatch(match: INewMatchRecord, authorId: string | null): Promise<string | null>;
	/** Marks one of the user's games as reviewed at a moment, or takes the mark off; false if not theirs. */
	setReviewedAt(userId: string, gameId: string, reviewedAt: Date | null): Promise<boolean>;
	/** What the match says now of the fields its source owns. */
	findSourceState(matchId: string): Promise<ISourceState | null>;
	/** Makes the match say what its source proposes (a SYNC revision by the user). */
	takeSourceProposal(matchId: string, proposal: ISourceState, authorId: string): Promise<void>;
	/** Keeps the user's version: the source's proposal becomes the baseline, so it is not made again. */
	keepOwnVersion(matchId: string, proposal: ISourceState): Promise<void>;
	/** Whether the user has a match of the source against the opponent at that moment. */
	hasMatch(
		userId: string,
		teamId: string,
		match: { source: MatchSource; opponentName: string; playedAt: Date }
	): Promise<boolean>;
	/**
	 * Replaces the match's notes with an edit made from `edit.version`, in one transaction: games
	 * left out are deleted, the others numbered again, and a USER revision is stored. False when the
	 * match has another version by now.
	 */
	updateMatch(matchId: string, userId: string, edit: UpdateMatch): Promise<boolean>;
	findOpponentTeam(matchId: string): Promise<IOpponentMemberRecord[]>;
	/** The archetypes the matches are tagged with (not those taken off), by match. */
	findTags(matchIds: string[]): Promise<Map<string, IMatchTagRecord[]>>;
	/** The archetypes a match of the user's in the format can be tagged with. */
	findTaggableArchetypes(userId: string, formatId: string): Promise<string[]>;
	/**
	 * Sets the user's tags of a match in one transaction: these archetypes and those `names` stand
	 * for (an archetype of the format with that name, whatever its case, or else a new tag of the
	 * user's given by hand only), and the others it had taken off for good.
	 */
	setTags(
		match: { id: string; userId: string; formatId: string },
		archetypeIds: string[],
		names: string[]
	): Promise<void>;
	/** The match's revisions, oldest first. */
	findRevisions(matchId: string): Promise<IRevisionRecord[]>;
	/**
	 * Of the replays, those that games of the user's other matches have now (a version brought
	 * back cannot take them).
	 */
	findReplaysInOtherMatches(
		userId: string,
		matchId: string,
		replayIds: string[]
	): Promise<string[]>;
	/**
	 * Brings the match back to a snapshot from `expectedVersion` in one transaction: its notes,
	 * opponent team, games (with their replays) and picks, then a USER revision. It stays in its
	 * team. False when the match has another version by now.
	 */
	restoreMatch(
		matchId: string,
		userId: string,
		snapshot: IMatchSnapshot,
		expectedVersion: number
	): Promise<boolean>;
	/** The logs of the replays, by replay id. */
	findReplayLogs(replayIds: string[]): Promise<Map<string, string>>;
	/** Dex names for an open team sheet: items and moves by id, abilities by species. */
	findSheetNames(
		itemIds: string[],
		moveIds: string[],
		speciesIds: string[]
	): Promise<Pick<ISheetNames, 'items' | 'moves' | 'abilities'>>;
	findMatches(matchIds: string[]): Promise<MatchRecord[]>;
	/** Deletes the matches with their games, picks, opponent sixes and revisions. */
	deleteMatches(matchIds: string[]): Promise<void>;
	/** The user's game, or null when it does not exist or belongs to someone else. */
	findOwnGame(userId: string, gameId: string): Promise<{ id: string; matchId: string } | null>;
	/**
	 * Deletes the game in one transaction: the last game deletes its match; otherwise the games left
	 * are numbered again, the match is recomputed and a USER revision is stored.
	 */
	deleteGame(gameId: string, matchId: string, authorId: string): Promise<{ matchDeleted: boolean }>;
}
