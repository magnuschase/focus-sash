import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import {
	createDatabase,
	migrationsFolder,
	retagAllMatches,
	runMigrations,
	type Database,
	type IDatabaseConnection,
} from '@focus-sash/db';
import { sql } from 'drizzle-orm';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';

const DATABASE_NAME = 'archetypes_migration';
/** The last migration before archetypes could apply to every format. */
const LAST_BEFORE = 41;
const MC = 'gen9championsvgc2026regmc';
const MD = 'gen9championsvgc2026regmd';

/** Ids tell what they are: archetypes a…, matches 1…, planned opponents 2…. */
const id = (prefix: string, number: number) =>
	`${prefix}0000000-0000-4000-8000-${String(number).padStart(12, '0')}`;
const archetype = (number: number) => id('a', number);
const match = (number: number) => id('1', number);
const planned = (number: number) => id('2', number);

const TR_MC = archetype(1);
const TR_MD = archetype(2);
const RAIN_MC = archetype(3);
const RAIN_MD = archetype(4);
const SUN_MC = archetype(5);
const SUN_MD = archetype(6);
const SNOW_MC = archetype(7);
const SNOW_MD = archetype(8);
const SAND_MC = archetype(9);
const OTHER_TR_MD = archetype(10);
const LONG_MC = archetype(11);
const LONG_MD = archetype(12);

/** A database as it was before the migration, with what archetypes of one format each led to. */
const seed = async (db: Database) => {
	await db.execute(sql`
		insert into users (id, name, email, email_verified, created_at, updated_at) values
			('red', 'Red', 'red@example.com', true, now(), now()),
			('blue', 'Blue', 'blue@example.com', true, now(), now())`);
	await db.execute(sql`
		insert into species (id, num, name, base_species, types, sprite_id)
		select lower(name), num, name, name, '{Normal}', lower(name)
		from (values ('Pelipper', 279), ('Torkoal', 324), ('Charizard', 6), ('Abomasnow', 460), ('Tyranitar', 248))
			as mons (name, num)`);
	await db.execute(sql`
		insert into teams (id, user_id, format_id, name, paste_text) values
			(${id('3', 1)}, 'red', ${MC}, 'M-C team', 'x'), (${id('3', 2)}, 'red', ${MD}, 'M-D team', 'x'),
			(${id('3', 3)}, 'blue', ${MD}, 'Blue team', 'x')`);
	await db.execute(sql`
		insert into archetypes (id, user_id, format_id, name, description, color, tag_threshold, created_at) values
			-- Tags by hand in both formats, like the ones on the archetypes page.
			(${TR_MC}, 'red', ${MC}, 'tr', '', 'PINK', null, '2026-11-20'),
			(${TR_MD}, 'red', ${MD}, 'TR', 'Trick Room', null, null, '2026-12-20'),
			-- With Pokémon in one, by hand in the other, which is used more.
			(${RAIN_MC}, 'red', ${MC}, 'rain', 'Pelipper', null, 1, '2026-11-20'),
			(${RAIN_MD}, 'red', ${MD}, 'rain', 'Typed', 'SKY', null, '2026-12-20'),
			-- Other Pokémon in each: not the same archetype.
			(${SUN_MC}, 'red', ${MC}, 'sun', '', 'ROSE', 1, '2026-11-20'),
			(${SUN_MD}, 'red', ${MD}, 'sun', '', 'AMBER', 1, '2026-12-20'),
			-- The same Pokémon in both, in another order.
			(${SNOW_MC}, 'red', ${MC}, 'snow', '', 'SKY', 2, '2026-11-20'),
			(${SNOW_MD}, 'red', ${MD}, 'snow', '', null, 2, '2026-12-20'),
			-- Only in one format, and another user's of a name Red has too.
			(${SAND_MC}, 'red', ${MC}, 'sand', '', null, 1, '2026-11-20'),
			(${OTHER_TR_MD}, 'blue', ${MD}, 'tr', '', 'LIME', null, '2026-12-20'),
			-- Two descriptions too long for one.
			(${LONG_MC}, 'red', ${MC}, 'balance', repeat('c', 300), null, null, '2026-11-20'),
			(${LONG_MD}, 'red', ${MD}, 'balance', repeat('d', 300), null, null, '2026-12-20')`);
	await db.execute(sql`
		insert into archetype_groups (id, archetype_id, position, weight, required) values
			(${id('4', 1)}, ${RAIN_MC}, 0, 1, true),
			(${id('4', 2)}, ${SUN_MC}, 0, 1, false), (${id('4', 3)}, ${SUN_MD}, 0, 1, false),
			(${id('4', 4)}, ${SNOW_MC}, 0, 2, false), (${id('4', 5)}, ${SNOW_MC}, 1, 1, false),
			(${id('4', 6)}, ${SNOW_MD}, 0, 1, false), (${id('4', 7)}, ${SNOW_MD}, 1, 2, false),
			(${id('4', 8)}, ${SAND_MC}, 0, 1, false)`);
	await db.execute(sql`
		insert into archetype_species (archetype_id, group_id, species_id) values
			(${RAIN_MC}, ${id('4', 1)}, 'pelipper'),
			(${SUN_MC}, ${id('4', 2)}, 'torkoal'), (${SUN_MD}, ${id('4', 3)}, 'charizard'),
			(${SNOW_MC}, ${id('4', 4)}, 'abomasnow'), (${SNOW_MC}, ${id('4', 5)}, 'pelipper'),
			(${SNOW_MD}, ${id('4', 6)}, 'pelipper'), (${SNOW_MD}, ${id('4', 7)}, 'abomasnow'),
			(${SAND_MC}, ${id('4', 8)}, 'tyranitar')`);
	await db.execute(sql`
		insert into matches (id, user_id, team_id, format_id, source, opponent_name, best_of, played_at) values
			(${match(1)}, 'red', ${id('3', 1)}, ${MC}, 'CHAMPIONS_MANUAL', 'C1', 1, now()),
			(${match(2)}, 'red', ${id('3', 2)}, ${MD}, 'CHAMPIONS_MANUAL', 'D1', 1, now()),
			(${match(3)}, 'red', ${id('3', 2)}, ${MD}, 'CHAMPIONS_MANUAL', 'D2', 1, now()),
			(${match(4)}, 'blue', ${id('3', 3)}, ${MD}, 'CHAMPIONS_MANUAL', 'B1', 1, now())`);
	await db.execute(sql`
		insert into opponent_team_members (match_id, slot, species_id) values
			(${match(1)}, 1, 'pelipper'), (${match(1)}, 2, 'torkoal'),
			(${match(2)}, 1, 'pelipper'), (${match(2)}, 2, 'torkoal'), (${match(2)}, 3, 'tyranitar'),
			(${match(3)}, 1, 'pelipper'), (${match(3)}, 2, 'abomasnow')`);
	await db.execute(sql`
		insert into match_archetypes (match_id, archetype_id, assigned_by, score, hidden) values
			(${match(1)}, ${TR_MC}, 'USER', null, false),
			(${match(1)}, ${RAIN_MC}, 'AUTO', 1, false),
			(${match(1)}, ${SUN_MC}, 'AUTO', 1, false),
			(${match(2)}, ${TR_MD}, 'USER', null, false),
			(${match(2)}, ${RAIN_MD}, 'USER', null, false),
			(${match(3)}, ${TR_MD}, 'USER', null, true),
			(${match(3)}, ${RAIN_MD}, 'USER', null, true),
			(${match(3)}, ${SNOW_MD}, 'AUTO', 3, false),
			(${match(4)}, ${OTHER_TR_MD}, 'USER', null, false)`);
	await db.execute(sql`
		insert into planned_opponents (id, user_id, team_id, name, position) values
			(${planned(1)}, 'red', ${id('3', 1)}, 'P1', 0), (${planned(2)}, 'red', ${id('3', 2)}, 'P2', 0),
			(${planned(3)}, 'red', ${id('3', 2)}, 'P3', 1)`);
	await db.execute(sql`
		insert into planned_opponent_archetypes (planned_opponent_id, archetype_id, hidden) values
			(${planned(1)}, ${TR_MC}, true),
			(${planned(2)}, ${RAIN_MD}, false),
			-- Its team changed its format: it has the tag of both.
			(${planned(3)}, ${TR_MC}, true), (${planned(3)}, ${TR_MD}, false)`);
};

describe('migration to archetypes of every format (integration)', () => {
	let admin: IDatabaseConnection;
	let connection: IDatabaseConnection;
	let db: Database;
	let folder: string;

	const rows = async (query: ReturnType<typeof sql>) =>
		(await db.execute(query)).rows.map((row) => Object.values(row));

	beforeAll(async () => {
		admin = createDatabase(inject('databaseUrl'));
		await admin.db.execute(sql.raw(`create database ${DATABASE_NAME}`));
		const url = new URL(inject('databaseUrl'));
		url.pathname = `/${DATABASE_NAME}`;
		connection = createDatabase(url.toString());
		db = connection.db;

		folder = await mkdtemp(path.join(tmpdir(), 'migrations-'));
		await cp(migrationsFolder, folder, { recursive: true });
		const journalPath = path.join(folder, 'meta/_journal.json');
		const journal = JSON.parse(await readFile(journalPath, 'utf8')) as {
			entries: Array<{ idx: number }>;
		};
		journal.entries = journal.entries.filter((entry) => entry.idx <= LAST_BEFORE);
		await writeFile(journalPath, JSON.stringify(journal));
		await migrate(db, { migrationsFolder: folder });
		await seed(db);
		expect(await runMigrations(db)).toBe(true);
	});

	afterAll(async () => {
		await connection?.pool.end();
		await admin?.db.execute(sql.raw(`drop database if exists ${DATABASE_NAME}`));
		await admin?.pool.end();
		await rm(folder, { recursive: true, force: true });
	});

	it('makes same-named archetypes one, unless they tag different teams', async () => {
		expect(
			await rows(sql`
				select user_id, name, color, tag_threshold, left(description, 20),
					array(select right(format_id, 3) from archetype_formats where archetype_id = id order by 1)
				from archetypes order by user_id, lower(name), color, description`)
		).toEqual([
			['blue', 'tr', 'LIME', null, '', []],
			// Joined they would be too long: apart, as they were.
			['red', 'balance', null, null, 'c'.repeat(20), ['gmc']],
			['red', 'balance', null, null, 'd'.repeat(20), ['gmd']],
			// The one with Pokémon, with the colour and the description of the other.
			['red', 'rain', 'SKY', 1, 'Pelipper\n\nTyped', []],
			['red', 'sand', null, 1, '', []],
			['red', 'snow', 'SKY', 2, '', []],
			['red', 'sun', 'ROSE', 1, '', ['gmc']],
			['red', 'sun', 'AMBER', 1, '', ['gmd']],
			// Used as much as the other, so the older one, with the other's description.
			['red', 'tr', 'PINK', null, 'Trick Room', []],
		]);
		expect(
			await rows(sql`
				select archetypes.name, archetype_groups.weight, archetype_species.species_id
				from archetype_species
				inner join archetype_groups on archetype_groups.id = archetype_species.group_id
				inner join archetypes on archetypes.id = archetype_species.archetype_id
				order by 1, 3`)
		).toEqual([
			['rain', 1, 'pelipper'],
			['sand', 1, 'tyranitar'],
			['snow', 2, 'abomasnow'],
			['snow', 1, 'pelipper'],
			['sun', 1, 'charizard'],
			['sun', 1, 'torkoal'],
		]);
	});

	it('keeps every tag, those taken off included', async () => {
		expect(
			await rows(sql`
				select matches.opponent_name, lower(archetypes.name), assigned_by, score, hidden
				from match_archetypes
				inner join matches on matches.id = match_id
				inner join archetypes on archetypes.id = archetype_id
				order by 1, 2`)
		).toEqual([
			['B1', 'tr', 'USER', null, false],
			['C1', 'rain', 'AUTO', 1, false],
			['C1', 'sun', 'AUTO', 1, false],
			['C1', 'tr', 'USER', null, false],
			['D1', 'rain', 'USER', null, false],
			['D1', 'tr', 'USER', null, false],
			['D2', 'rain', 'USER', null, true],
			['D2', 'snow', 'AUTO', 3, false],
			['D2', 'tr', 'USER', null, true],
		]);
		expect(
			await rows(sql`
				select planned_opponents.name, lower(archetypes.name), hidden
				from planned_opponent_archetypes
				inner join planned_opponents on planned_opponents.id = planned_opponent_id
				inner join archetypes on archetypes.id = archetype_id
				order by 1, 2`)
		).toEqual([
			['P1', 'tr', true],
			['P2', 'rain', false],
			// Given in one format and taken off in the other: it is shown, as it was.
			['P3', 'tr', false],
		]);
	});

	it('tags the matches of other formats once they are tagged again', async () => {
		await retagAllMatches(db);
		expect(
			await rows(sql`
				select matches.opponent_name, archetypes.name, assigned_by, hidden
				from match_archetypes
				inner join matches on matches.id = match_id
				inner join archetypes on archetypes.id = archetype_id
				where matches.user_id = 'red' and lower(archetypes.name) <> 'tr'
				order by 1, 2`)
		).toEqual([
			['C1', 'rain', 'AUTO', false],
			// Torkoal is M-C's sun only.
			['C1', 'sun', 'AUTO', false],
			['D1', 'rain', 'USER', false],
			['D1', 'sand', 'AUTO', false],
			// Rain taken off stays off.
			['D2', 'rain', 'USER', true],
			['D2', 'snow', 'AUTO', false],
		]);
		expect(await runMigrations(db)).toBe(false);
	});
});
