import { sql } from 'drizzle-orm';
import {
	boolean,
	check,
	index,
	pgEnum,
	pgTable,
	primaryKey,
	smallint,
	text,
	timestamp,
	uniqueIndex,
	uuid,
} from 'drizzle-orm/pg-core';
import { user } from './auth';
import { formats, species } from './dex';
import { matches } from './matches';

export const archetypeTagSourceEnum = pgEnum('archetype_tag_source', ['AUTO', 'USER']);

/**
 * A kind of opposing team (Sun, Trick Room, Rain…), told apart by the Pokémon it brings, or a tag
 * the user gives by hand. Without a user it is a preset every user has, kept by admins.
 */
export const archetypes = pgTable(
	'archetypes',
	{
		id: uuid().primaryKey().defaultRandom(),
		/** Null for a preset. */
		userId: text().references(() => user.id, { onDelete: 'cascade' }),
		formatId: text()
			.notNull()
			.references(() => formats.id, { onDelete: 'restrict' }),
		name: text().notNull(),
		description: text().notNull().default(''),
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
		index().on(table.formatId),
		// One name per owner (presets count as one) and format, whatever its case.
		uniqueIndex('archetypes_owner_format_name_unique').on(
			sql`coalesce(${table.userId}, '')`,
			table.formatId,
			sql`lower(${table.name})`
		),
		check('archetypes_name_length', sql`char_length(${table.name}) between 1 and 40`),
		check(
			'archetypes_tag_threshold_positive',
			sql`${table.tagThreshold} is null or ${table.tagThreshold} > 0`
		),
	]
);

/** The Pokémon of an archetype, each weighing what it says about it (a core Pokémon more). */
export const archetypeSpecies = pgTable(
	'archetype_species',
	{
		archetypeId: uuid()
			.notNull()
			.references(() => archetypes.id, { onDelete: 'cascade' }),
		speciesId: text()
			.notNull()
			.references(() => species.id, { onDelete: 'restrict' }),
		weight: smallint().notNull(),
	},
	(table) => [
		primaryKey({ columns: [table.archetypeId, table.speciesId] }),
		check('archetype_species_weight_range', sql`${table.weight} between 1 and 10`),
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
