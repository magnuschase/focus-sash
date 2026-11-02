import { sql } from 'drizzle-orm';
import {
	boolean,
	check,
	index,
	integer,
	pgEnum,
	pgTable,
	smallint,
	text,
	timestamp,
} from 'drizzle-orm/pg-core';

export const gameEnum = pgEnum('game', ['CHAMPIONS', 'SCARLET_VIOLET']);

/** Battle formats (Showdown format ids). Seeded by a data migration; admins can add more later. */
export const formats = pgTable(
	'formats',
	{
		id: text().primaryKey(),
		name: text().notNull().unique(),
		game: gameEnum().notNull(),
		regulation: text().notNull(),
		bestOf: smallint().notNull().default(1),
		isActive: boolean().notNull().default(true),
		createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	},
	(table) => [check('formats_best_of_check', sql`${table.bestOf} in (1, 3)`)]
);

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
