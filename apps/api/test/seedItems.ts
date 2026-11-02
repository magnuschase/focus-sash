import type { NestExpressApplication } from '@nestjs/platform-express';
import { items, type Database } from '@focus-sash/db';
import { DATABASE } from '../src/database/database.tokens';

/** Minimal item list for tests: [showdown id, name, icon sheet index]. */
export const seedItems = async (
	app: NestExpressApplication,
	entries: Array<[string, string, number]>
) => {
	await app
		.get<Database>(DATABASE)
		.insert(items)
		.values(entries.map(([id, name, spriteNum]) => ({ id, num: 0, name, spriteNum })));
};
