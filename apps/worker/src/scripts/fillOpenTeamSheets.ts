import { existsSync } from 'node:fs';
import path from 'node:path';
import { createDatabase } from '@focus-sash/db';
import { ImportsRepository } from '../imports/imports.repository';

/** The .env files the worker reads, where they exist; variables already set win. */
const loadEnvFiles = () =>
	[path.resolve(process.cwd(), '.env'), path.resolve(process.cwd(), '../../.env')]
		.filter((file) => existsSync(file))
		.forEach((file) => process.loadEnvFile(file));

/**
 * Fills the opponents' sets of Showdown matches imported before open team sheets were stored, from
 * their replays. Run once: `pnpm --filter @focus-sash/worker sheets:fill` after a build.
 */
const fillOpenTeamSheets = async () => {
	loadEnvFiles();
	const databaseUrl = process.env.DATABASE_URL;
	if (!databaseUrl) {
		throw new Error('DATABASE_URL is not set');
	}
	const connection = createDatabase(databaseUrl);
	try {
		const filled = await new ImportsRepository(connection.db).fillOpenTeamSheets();
		process.stdout.write(
			`Filled ${filled.pokemon} Pokémon of ${filled.matches} matches from open team sheets\n`
		);
	} finally {
		await connection.pool.end();
	}
};

fillOpenTeamSheets().catch((error: unknown) => {
	process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
	process.exitCode = 1;
});
