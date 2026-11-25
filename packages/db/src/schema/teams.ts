import { sql } from 'drizzle-orm';
import {
	boolean,
	check,
	index,
	jsonb,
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

export const playerPlatformEnum = pgEnum('player_platform', ['SHOWDOWN', 'LIMITLESS', 'RK9']);

/** The user's names on other platforms (Showdown alts, Limitless username, RK9 full name). */
export const playerAliases = pgTable(
	'player_aliases',
	{
		id: uuid().primaryKey().defaultRandom(),
		userId: text()
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		platform: playerPlatformEnum().notNull(),
		handle: text().notNull(),
		createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	},
	(table) => [
		uniqueIndex('player_aliases_user_platform_handle_unique').on(
			table.userId,
			table.platform,
			sql`lower(${table.handle})`
		),
	]
);

export const teams = pgTable(
	'teams',
	{
		id: uuid().primaryKey().defaultRandom(),
		userId: text()
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		formatId: text()
			.notNull()
			.references(() => formats.id, { onDelete: 'restrict' }),
		name: text().notNull(),
		pasteUrl: text(),
		/** The team's paste: as imported, then as its sets were changed, so it can be exported again. */
		pasteText: text(),
		/** The paste at `pasteUrl` as it was linked, to tell whether the team has changed since. */
		linkedPasteText: text(),
		isActive: boolean().notNull().default(false),
		archivedAt: timestamp({ withTimezone: true }),
		createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
		updatedAt: timestamp({ withTimezone: true })
			.notNull()
			.defaultNow()
			.$onUpdate(() => new Date()),
	},
	(table) => [
		index().on(table.userId),
		// A user has at most one active team (the one shown in the header).
		uniqueIndex('teams_one_active_per_user')
			.on(table.userId)
			.where(sql`${table.isActive}`),
		check(
			'teams_archived_not_active',
			sql`not (${table.isActive} and ${table.archivedAt} is not null)`
		),
		check('teams_name_length', sql`char_length(${table.name}) between 1 and 60`),
	]
);

/** Stat spread from a paste (EVs / IVs), e.g. { hp: 252, spa: 252, spe: 4 }. */
export type StatSpread = Partial<Record<'hp' | 'atk' | 'def' | 'spa' | 'spd' | 'spe', number>>;

export const teamMembers = pgTable(
	'team_members',
	{
		teamId: uuid()
			.notNull()
			.references(() => teams.id, { onDelete: 'cascade' }),
		slot: smallint().notNull(),
		speciesId: text()
			.notNull()
			.references(() => species.id, { onDelete: 'restrict' }),
		nickname: text(),
		item: text(),
		ability: text(),
		nature: text(),
		evs: jsonb().$type<StatSpread>(),
		ivs: jsonb().$type<StatSpread>(),
		moves: text()
			.array()
			.notNull()
			.default(sql`'{}'::text[]`),
	},
	(table) => [
		primaryKey({ columns: [table.teamId, table.slot] }),
		uniqueIndex('team_members_team_species_unique').on(table.teamId, table.speciesId),
		check('team_members_slot_range', sql`${table.slot} between 1 and 6`),
		check('team_members_moves_max_4', sql`coalesce(array_length(${table.moves}, 1), 0) <= 4`),
	]
);
