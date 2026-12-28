import type {
	ArchetypesQuery,
	IArchetypeRule,
	IMegaDex,
	PaletteColor,
	SaveArchetype,
} from '@focus-sash/contracts';

/** An archetype with its Pokémon and how many of the user's matches it tags. */
export interface IArchetypeRecord {
	id: string;
	userId: string | null;
	/** The formats it is restricted to; none when it applies to every format. */
	formatIds: string[];
	name: string;
	description: string;
	color: PaletteColor | null;
	/** Null for a tag given by hand only. */
	tagThreshold: number | null;
	updatedAt: Date;
	/** Rows of Pokémon doing the same job, in order. */
	groups: Array<{
		weight: number;
		required: boolean;
		pokemon: Array<{ speciesId: string; name: string; spriteId: string }>;
	}>;
	/** The user's matches tagged with it, by format; only the formats with any. */
	matchesByFormat: Array<{ formatId: string; matches: number }>;
}

export interface IArchetypesRepository {
	/**
	 * The presets and the user's own archetypes, presets first, then by name; those that apply to the
	 * query's format when it has one.
	 */
	findPage(
		userId: string,
		query: ArchetypesQuery
	): Promise<{ items: IArchetypeRecord[]; total: number }>;
	findOne(userId: string, archetypeId: string): Promise<IArchetypeRecord | null>;
	/** Of the formats, those there are. */
	findKnownFormats(formatIds: string[]): Promise<string[]>;
	/** Of the species, those the dex has. */
	findKnownSpecies(speciesIds: string[]): Promise<string[]>;
	/** The opponent's six of each of the user's matches in the format. */
	findOpponentSixes(userId: string, formatId: string): Promise<string[][]>;
	findSpeciesRecords(speciesIds: string[]): Promise<
		Array<{
			id: string;
			name: string;
			spriteId: string;
			baseSpecies: string;
			sameAs: string | null;
		}>
	>;
	/** The presets and the user's own archetypes that apply to the format and tag automatically. */
	findRules(userId: string, formatId: string): Promise<IArchetypeRule[]>;
	findMegaDex(lookups: {
		baseOf: (speciesId: string) => string;
		sameAs: (speciesId: string) => string;
	}): Promise<IMegaDex>;
	/**
	 * Stores a new archetype (a preset without an owner) and tags its owner's matches (every
	 * user's, for a preset) of its formats again, in one transaction. Returns its id, or null when
	 * the owner has another of its name in one of those formats.
	 */
	create(input: Omit<SaveArchetype, 'preset'>, ownerId: string | null): Promise<string | null>;
	/**
	 * Replaces an archetype and tags the matches it can tag again, in one transaction; where it no
	 * longer applies its tags go, those given by hand too. False when the owner has another of its
	 * name in one of its formats.
	 */
	update(
		archetypeId: string,
		input: Omit<SaveArchetype, 'preset'>,
		ownerId: string | null
	): Promise<boolean>;
	/** Deletes an archetype with its tags. */
	delete(archetypeId: string): Promise<void>;
	/** Tags every match again; returns how many users' matches it tagged. */
	retagAllMatches(): Promise<number>;
}
