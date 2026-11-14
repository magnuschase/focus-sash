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
	formatId: string;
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
	matches: number;
}

export interface IArchetypesRepository {
	/** The presets and the user's own archetypes, presets first, then by name. */
	findPage(
		userId: string,
		query: ArchetypesQuery
	): Promise<{ items: IArchetypeRecord[]; total: number }>;
	findOne(userId: string, archetypeId: string): Promise<IArchetypeRecord | null>;
	formatExists(formatId: string): Promise<boolean>;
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
	/** The presets and the user's own archetypes of the format that tag automatically. */
	findRules(userId: string, formatId: string): Promise<IArchetypeRule[]>;
	findMegaDex(lookups: {
		baseOf: (speciesId: string) => string;
		sameAs: (speciesId: string) => string;
	}): Promise<IMegaDex>;
	/**
	 * Stores a new archetype (a preset without an owner) and tags its owner's matches (every
	 * user's, for a preset) of its format again, in one transaction. Returns its id.
	 */
	create(input: Omit<SaveArchetype, 'preset'>, ownerId: string | null): Promise<string>;
	/** Replaces an archetype and tags the matches it can tag again, in one transaction. */
	update(
		archetypeId: string,
		input: Omit<SaveArchetype, 'preset'>,
		ownerId: string | null
	): Promise<void>;
	/** Deletes an archetype with its tags. */
	delete(archetypeId: string): Promise<void>;
}
