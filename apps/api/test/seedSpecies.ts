import type { NestExpressApplication } from '@nestjs/platform-express';
import { species, type Database } from '@focus-sash/db';
import { DATABASE } from '../src/database/database.tokens';

/** Minimal dex for tests: [showdown id, name, dex number]. */
export const seedSpecies = async (
	app: NestExpressApplication,
	entries: Array<[string, string, number]>
) => {
	await app
		.get<Database>(DATABASE)
		.insert(species)
		.values(
			entries.map(([id, name, num]) => ({
				id,
				num,
				name,
				baseSpecies: name.split('-')[0] ?? name,
				forme: name.includes('-') ? name.slice(name.indexOf('-') + 1) : null,
				types: ['Normal'],
				spriteId: id,
			}))
		);
};
