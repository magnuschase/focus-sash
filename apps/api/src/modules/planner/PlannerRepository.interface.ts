import type {
	CreatePlannedOpponent,
	IArchetypeRule,
	IMegaDex,
	MatchResult,
	PaletteColor,
	PlannedOpponentSource,
	PlannedOpponentsQuery,
	SavePlannedOpponent,
	StatSpreadValues,
} from '@focus-sash/contracts';

/** A planned opponent with its six in slot order and its plans in order. */
export interface IPlannedOpponentRecord {
	id: string;
	teamId: string;
	name: string;
	notes: string;
	color: PaletteColor | null;
	position: number;
	source: PlannedOpponentSource;
	sourceMatchId: string | null;
	pasteUrl: string | null;
	version: number;
	updatedAt: Date;
	members: Array<{
		speciesId: string;
		item: string | null;
		ability: string | null;
		nature: string | null;
		evs: StatSpreadValues | null;
		moves: string[];
	}>;
	plans: Array<{
		id: string;
		leadA: string;
		leadB: string;
		backA: string | null;
		backB: string | null;
		notes: string;
		/** In order. */
		links: Array<{ url: string; note: string }>;
	}>;
}

/** A match of the team's with its game results and its opponent six, to find it in the planner. */
export interface IPlannerMatchRecord {
	id: string;
	opponentName: string;
	playedAt: Date;
	bestOf: number;
	result: MatchResult | null;
	/** In game order. */
	gameResults: Array<MatchResult | null>;
	/** Of the games that have one, in game order. */
	replays: Array<{ gameNumber: number; id: string; password: string | null }>;
	six: string[];
}

export interface IPlannerRepository {
	/** The team's format when the team is the user's, else null. */
	findOwnTeamFormat(userId: string, teamId: string): Promise<string | null>;
	/** Species ids of the team's six. */
	findTeamSpecies(teamId: string): Promise<string[]>;
	/** In the planner's order. */
	findPage(
		userId: string,
		query: PlannedOpponentsQuery
	): Promise<{ items: IPlannedOpponentRecord[]; total: number }>;
	findOne(userId: string, plannedOpponentId: string): Promise<IPlannedOpponentRecord | null>;
	/** Ids of the team's planned opponents. */
	findIdsOfTeam(teamId: string): Promise<string[]>;
	/** The pokepast.es links the team's planned opponents were imported from. */
	findPasteUrlsOfTeam(teamId: string): Promise<string[]>;
	findSpecies(ids: string[]): Promise<Array<{ id: string; name: string; spriteId: string }>>;
	/** Base species id of every species id. */
	findBaseSpecies(): Promise<Map<string, string>>;
	/** The dex's Mega forms and Mega Stones; `baseOf` answers for the other species. */
	/** What each species counts as when opposing teams are compared, by id. */
	findSameAs(): Promise<Map<string, string>>;
	findMegaDex(lookups: {
		baseOf: (speciesId: string) => string;
		sameAs: (speciesId: string) => string;
	}): Promise<IMegaDex>;
	isOwnMatch(userId: string, matchId: string): Promise<boolean>;
	/** The team's matches, latest first, leaving out `excludeMatchIds`. */
	findTeamMatches(
		userId: string,
		teamId: string,
		excludeMatchIds: string[]
	): Promise<IPlannerMatchRecord[]>;
	/** The presets and the user's own archetypes that apply to the format and tag automatically. */
	findArchetypeRules(
		userId: string,
		formatId: string
	): Promise<Array<IArchetypeRule & { name: string; color: PaletteColor | null }>>;
	/**
	 * The archetypes the user gave planned opponents by hand, and those they took off them
	 * (`hidden`); of those that apply to the format, as their team may have changed its own.
	 */
	findArchetypeEdits(
		plannedOpponentIds: string[],
		formatId: string
	): Promise<
		Array<{
			plannedOpponentId: string;
			id: string;
			name: string;
			color: PaletteColor | null;
			hidden: boolean;
		}>
	>;
	/** Ids of the archetypes that apply to the format, to tag with: presets and the user's own. */
	findTaggableArchetypes(userId: string, formatId: string): Promise<string[]>;
	/**
	 * Tags a planned opponent by hand with `archetypeIds` and `names` (made tags given by hand
	 * only when the format has no archetype of that name), and no others; of `unwanted`, those not
	 * given stay off.
	 */
	setArchetypes(
		planned: { id: string; userId: string; formatId: string },
		archetypeIds: string[],
		names: string[],
		unwanted: string[]
	): Promise<void>;
	/** Stores a new planned opponent after the team's others. Returns its id. */
	create(
		userId: string,
		input: CreatePlannedOpponent & { source: PlannedOpponentSource }
	): Promise<string>;
	/**
	 * Replaces a planned opponent's notes, six and plans when it is still at `version`, raising it.
	 * False when it was at another version.
	 */
	update(plannedOpponentId: string, input: SavePlannedOpponent, version: number): Promise<boolean>;
	delete(plannedOpponentId: string): Promise<void>;
	/** Puts the team's planned opponents in the order of `ids`. */
	reorder(teamId: string, ids: string[]): Promise<void>;
}
