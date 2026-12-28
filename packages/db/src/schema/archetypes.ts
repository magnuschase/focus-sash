import { sql } from 'drizzle-orm';
import {
	boolean,
	check,
	foreignKey,
	index,
	pgEnum,
	pgTable,
	primaryKey,
	smallint,
	text,
	timestamp,
	unique,
	uuid,
} from 'drizzle-orm/pg-core';
import { user } from './auth';
import { formats, species } from './dex';
import { matches } from './matches';

export const archetypeTagSourceEnum = pgEnum('archetype_tag_source', ['AUTO', 'USER']);

/** The colours an archetype or a planned team can be marked with; the UI tints with them. */
export const paletteColorEnum = pgEnum('palette_color', [
	'ROSE',
	'ORANGE',
	'AMBER',
	'LIME',
	'TEAL',
	'SKY',
	'VIOLET',
	'PINK',
	'GREEN',
	'INDIGO',
	'FUCHSIA',
	'SLATE',
]);

/**
 * A kind of opposing team (Sun, Trick Room, Rain…), told apart by the Pokémon it brings, or a tag
 * the user gives by hand. Without a user it is a preset every user has, kept by admins. It applies to
 * every format unless `archetype_formats` restricts it to some. In any one format an owner has at
 * most one of a name, whatever its case: whoever writes a name checks that under
 * `lockArchetypeNames`.
 */
export const archetypes = pgTable(
	'archetypes',
	{
		id: uuid().primaryKey().defaultRandom(),
		/** Null for a preset. */
		userId: text().references(() => user.id, { onDelete: 'cascade' }),
		name: text().notNull(),
		description: text().notNull().default(''),
		/** Tints its tags; none by default. */
		color: paletteColorEnum(),
		/**
		 * The weights of its Pokémon an opponent team has to add up to for the automatic tag; null
		 * for a tag given by hand only, which has no Pokémon.
		 */
		tagThreshold: smallint(),
		createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
		updatedAt: timestamp({ withTimezone: true })
			.notNull()
			.defaultNow()
			.$onUpdate(() => new Date()),
	},
	(table) => [
		index().on(table.userId),
		check('archetypes_name_length', sql`char_length(${table.name}) between 1 and 40`),
		check(
			'archetypes_tag_threshold_positive',
			sql`${table.tagThreshold} is null or ${table.tagThreshold} > 0`
		),
	]
);

/**
 * The formats an archetype is restricted to; one without any applies to every format, those to come
 * included.
 */
export const archetypeFormats = pgTable(
	'archetype_formats',
	{
		archetypeId: uuid()
			.notNull()
			.references(() => archetypes.id, { onDelete: 'cascade' }),
		// Deleting a format would lift the restriction of an archetype that has no other.
		formatId: text()
			.notNull()
			.references(() => formats.id, { onDelete: 'restrict' }),
	},
	(table) => [
		primaryKey({ columns: [table.archetypeId, table.formatId] }),
		index().on(table.formatId),
	]
);

/**
 * A row of an archetype's Pokémon: Pokémon doing the same job (e.g. the sun setters), weighing what
 * they say about it (a core Pokémon more). A team with any of them scores the weight once; a
 * required row has to be on the team for the archetype to fit at all.
 */
export const archetypeGroups = pgTable(
	'archetype_groups',
	{
		id: uuid().primaryKey().defaultRandom(),
		archetypeId: uuid()
			.notNull()
			.references(() => archetypes.id, { onDelete: 'cascade' }),
		/** Its place among the archetype's rows, from 0. */
		position: smallint().notNull(),
		weight: smallint().notNull(),
		required: boolean().notNull().default(false),
	},
	(table) => [
		unique('archetype_groups_archetype_position_unique').on(table.archetypeId, table.position),
		// The target of archetype_species' key, which keeps a Pokémon in a row of its own archetype.
		unique('archetype_groups_id_archetype_unique').on(table.id, table.archetypeId),
		check('archetype_groups_weight_range', sql`${table.weight} between 1 and 10`),
		check('archetype_groups_position', sql`${table.position} >= 0`),
	]
);

/** The Pokémon of an archetype, each in one of its rows. */
export const archetypeSpecies = pgTable(
	'archetype_species',
	{
		archetypeId: uuid()
			.notNull()
			.references(() => archetypes.id, { onDelete: 'cascade' }),
		groupId: uuid().notNull(),
		speciesId: text()
			.notNull()
			.references(() => species.id, { onDelete: 'restrict' }),
	},
	(table) => [
		// A Pokémon is in one row of an archetype at most.
		primaryKey({ columns: [table.archetypeId, table.speciesId] }),
		foreignKey({
			name: 'archetype_species_group_fk',
			columns: [table.groupId, table.archetypeId],
			foreignColumns: [archetypeGroups.id, archetypeGroups.archetypeId],
		}).onDelete('cascade'),
		index().on(table.groupId),
	]
);

/**
 * The archetypes a match's opponent team is tagged with: automatically, when it fits one (business
 * rule 7), or by the user. A tag the user took off stays off (`hidden`); automatic tagging never
 * touches the user's tags.
 */
export const matchArchetypes = pgTable(
	'match_archetypes',
	{
		matchId: uuid()
			.notNull()
			.references(() => matches.id, { onDelete: 'cascade' }),
		archetypeId: uuid()
			.notNull()
			.references(() => archetypes.id, { onDelete: 'cascade' }),
		assignedBy: archetypeTagSourceEnum().notNull(),
		/** What the opponent team scored for an automatic tag; null for one by the user. */
		score: smallint(),
		hidden: boolean().notNull().default(false),
		createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	},
	(table) => [
		primaryKey({ columns: [table.matchId, table.archetypeId] }),
		index().on(table.archetypeId),
		check(
			'match_archetypes_hidden_by_user',
			sql`not ${table.hidden} or ${table.assignedBy} = 'USER'`
		),
	]
);
