import { sql } from 'drizzle-orm';
import { boolean, index, integer, pgEnum, pgTable, text, timestamp } from 'drizzle-orm/pg-core';

export const gameEnum = pgEnum('game', ['CHAMPIONS', 'SCARLET_VIOLET']);

/**
 * Battle formats, one per regulation (best-of is a property of a match, not of the format).
 * Seeded by data migrations; the id is the regulation's main Showdown format id.
 */
export const formats = pgTable('formats', {
	id: text().primaryKey(),
	name: text().notNull().unique(),
	game: gameEnum().notNull(),
	regulation: text().notNull(),
	/** Showdown format ids played under this regulation (e.g. its Bo1 and Bo3 ladders). */
	showdownIds: text()
		.array()
		.notNull()
		.default(sql`'{}'::text[]`),
	isActive: boolean().notNull().default(true),
	createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

/** Pokémon species and forms, synced from Pokémon Showdown's pokedex. */
export const species = pgTable(
	'species',
	{
		id: text().primaryKey(),
		num: integer().notNull(),
		name: text().notNull().unique(),
		baseSpecies: text().notNull(),
		forme: text(),
		types: text().array().notNull(),
		spriteId: text().notNull(),
		isMega: boolean().notNull().default(false),
		/**
		 * The species it counts as when opposing teams are compared: its base species when it only
		 * looks different or changes in battle (same types and abilities), else itself. Null until the
		 * next sync of the dex.
		 */
		sameAs: text(),
		/**
		 * For a form only taken in battle (a Mega form, Palafin-Hero): the species it is out of
		 * battle, e.g. raichumegax → raichu, meowsticfmega → meowsticf.
		 */
		outOfBattle: text(),
		/** A form that only looks different (Vivillon-Polar), with the data of its species. */
		isCosmetic: boolean().notNull().default(false),
		/** First, second and hidden ability, as far as it has them. */
		abilities: text()
			.array()
			.notNull()
			.default(sql`'{}'::text[]`),
		isNonstandard: text(),
		updatedAt: timestamp({ withTimezone: true })
			.notNull()
			.defaultNow()
			.$onUpdate(() => new Date()),
	},
	(table) => [
		index().on(table.baseSpecies),
		// Prefix/substring search by name for autocomplete.
		index('species_name_lower_idx').on(sql`lower(${table.name})`),
	]
);

/** Held items (Showdown item data), including mega stones; used for item icons and autocomplete. */
export const items = pgTable('items', {
	id: text().primaryKey(),
	num: integer().notNull(),
	name: text().notNull().unique(),
	/** Index into Showdown's item icon sheet (16 icons of 24×24 px per row). */
	spriteNum: integer().notNull(),
	/** For mega stones: the mega form it unlocks (e.g. "Charizard-Mega-Y"). */
	megaEvolvesTo: text(),
	/** Pokémon Champions has it (its teambuilder offers it). */
	champions: boolean().notNull().default(false),
	isNonstandard: text(),
	updatedAt: timestamp({ withTimezone: true })
		.notNull()
		.defaultNow()
		.$onUpdate(() => new Date()),
});

/** Moves (Showdown move data, without Z- and Max moves); used for autocomplete in match notes. */
export const moves = pgTable(
	'moves',
	{
		id: text().primaryKey(),
		num: integer().notNull(),
		name: text().notNull().unique(),
		type: text().notNull(),
		/** Physical, Special or Status. */
		category: text().notNull(),
		isNonstandard: text(),
		updatedAt: timestamp({ withTimezone: true })
			.notNull()
			.defaultNow()
			.$onUpdate(() => new Date()),
	},
	(table) => [index('moves_name_lower_idx').on(sql`lower(${table.name})`)]
);
