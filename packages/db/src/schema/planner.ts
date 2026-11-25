import { sql } from 'drizzle-orm';
import {
	boolean,
	check,
	index,
	integer,
	jsonb,
	pgEnum,
	pgTable,
	primaryKey,
	smallint,
	text,
	timestamp,
	unique,
	uniqueIndex,
	uuid,
} from 'drizzle-orm/pg-core';
import { archetypes, paletteColorEnum } from './archetypes';
import { user } from './auth';
import { species } from './dex';
import { matches } from './matches';
import { teams, type StatSpread } from './teams';

export const plannedOpponentSourceEnum = pgEnum('planned_opponent_source', [
	'MANUAL',
	'FROM_MATCH',
	'LIMITLESS',
	'POKEDATA',
]);

/**
 * An opposing team the user prepares one of their teams for, in the team's matchup planner: typed
 * in or pasted, taken from one of their matches, or from a tournament.
 */
export const plannedOpponents = pgTable(
	'planned_opponents',
	{
		id: uuid().primaryKey().defaultRandom(),
		userId: text()
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		teamId: uuid()
			.notNull()
			.references(() => teams.id, { onDelete: 'cascade' }),
		name: text().notNull(),
		notes: text().notNull().default(''),
		/** Tints its card; none by default. */
		color: paletteColorEnum(),
		/** Its place in the team's planner, from 0. */
		position: integer().notNull(),
		source: plannedOpponentSourceEnum().notNull().default('MANUAL'),
		/** The match its six was taken from. */
		sourceMatchId: uuid().references(() => matches.id, { onDelete: 'set null' }),
		/** The pokepast.es link its six was imported from, e.g. to share it. */
		pasteUrl: text(),
		/** Raised by every edit, for optimistic locking (business rule 4). */
		version: integer().notNull().default(1),
		createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
		updatedAt: timestamp({ withTimezone: true })
			.notNull()
			.defaultNow()
			.$onUpdate(() => new Date()),
	},
	(table) => [
		index().on(table.teamId, table.position),
		index().on(table.userId),
		// Deleting a match finds the plans taken from it here instead of reading every plan.
		index().on(table.sourceMatchId),
		check('planned_opponents_name_length', sql`char_length(${table.name}) between 1 and 60`),
		check('planned_opponents_position', sql`${table.position} >= 0`),
		check('planned_opponents_version_positive', sql`${table.version} > 0`),
	]
);

/** The six of a planned opponent as far as it is known, with what is known of each set. */
export const plannedOpponentMembers = pgTable(
	'planned_opponent_members',
	{
		plannedOpponentId: uuid()
			.notNull()
			.references(() => plannedOpponents.id, { onDelete: 'cascade' }),
		slot: smallint().notNull(),
		speciesId: text()
			.notNull()
			.references(() => species.id, { onDelete: 'restrict' }),
		item: text(),
		ability: text(),
		nature: text(),
		/** In Champions, its Stat Points. */
		evs: jsonb().$type<StatSpread>(),
		moves: text()
			.array()
			.notNull()
			.default(sql`'{}'::text[]`),
	},
	(table) => [
		primaryKey({ columns: [table.plannedOpponentId, table.slot] }),
		uniqueIndex('planned_opponent_members_species_unique').on(
			table.plannedOpponentId,
			table.speciesId
		),
		check('planned_opponent_members_slot_range', sql`${table.slot} between 1 and 6`),
		check(
			'planned_opponent_members_moves_max_4',
			sql`coalesce(array_length(${table.moves}, 1), 0) <= 4`
		),
	]
);

/**
 * A plan for a planned opponent: which two of the team's six lead, which (at most) two stay in the
 * back, and how the game should go.
 */
export const matchupPlans = pgTable(
	'matchup_plans',
	{
		id: uuid().primaryKey().defaultRandom(),
		plannedOpponentId: uuid()
			.notNull()
			.references(() => plannedOpponents.id, { onDelete: 'cascade' }),
		/** Its place among the opponent's plans, from 0. */
		position: smallint().notNull(),
		leadA: text()
			.notNull()
			.references(() => species.id, { onDelete: 'restrict' }),
		leadB: text()
			.notNull()
			.references(() => species.id, { onDelete: 'restrict' }),
		backA: text().references(() => species.id, { onDelete: 'restrict' }),
		backB: text().references(() => species.id, { onDelete: 'restrict' }),
		notes: text().notNull().default(''),
	},
	(table) => [
		unique('matchup_plans_position_unique').on(table.plannedOpponentId, table.position),
		check('matchup_plans_position', sql`${table.position} >= 0`),
		check('matchup_plans_leads_differ', sql`${table.leadA} <> ${table.leadB}`),
		check(
			'matchup_plans_back_a_before_b',
			sql`${table.backB} is null or ${table.backA} is not null`
		),
	]
);

/**
 * A link kept with a plan: a replay or a video of the matchup, the user's or anyone's, with what
 * to look at in it.
 */
export const matchupPlanLinks = pgTable(
	'matchup_plan_links',
	{
		planId: uuid()
			.notNull()
			.references(() => matchupPlans.id, { onDelete: 'cascade' }),
		/** Its place among the plan's links, from 0. */
		position: smallint().notNull(),
		url: text().notNull(),
		note: text().notNull().default(''),
	},
	(table) => [
		primaryKey({ columns: [table.planId, table.position] }),
		check('matchup_plan_links_position', sql`${table.position} between 0 and 9`),
		check('matchup_plan_links_url_length', sql`char_length(${table.url}) between 1 and 500`),
		check('matchup_plan_links_note_length', sql`char_length(${table.note}) <= 200`),
	]
);

/**
 * The archetypes the user gave a planned opponent by hand, and those they took off it (`hidden`).
 * The others it fits are tagged automatically (business rule 7), worked out whenever it is read; a
 * tag taken off stays off whatever its six fits.
 */
export const plannedOpponentArchetypes = pgTable(
	'planned_opponent_archetypes',
	{
		plannedOpponentId: uuid()
			.notNull()
			.references(() => plannedOpponents.id, { onDelete: 'cascade' }),
		archetypeId: uuid()
			.notNull()
			.references(() => archetypes.id, { onDelete: 'cascade' }),
		hidden: boolean().notNull().default(false),
		createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	},
	(table) => [
		primaryKey({ columns: [table.plannedOpponentId, table.archetypeId] }),
		index().on(table.archetypeId),
	]
);
