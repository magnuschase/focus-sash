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
