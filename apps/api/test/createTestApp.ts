import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test, type TestingModuleBuilder } from '@nestjs/testing';
import { sql } from 'drizzle-orm';
import type { Database } from '@focus-sash/db';
import { inject } from 'vitest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configureApp';
import { DATABASE } from '../src/database/database.tokens';

export interface ICreateTestAppOptions {
	/** Swap providers, e.g. external data sources, before the module is compiled. */
	override?: (builder: TestingModuleBuilder) => TestingModuleBuilder;
}

/**
 * Boots the real AppModule against the Testcontainers Postgres started in globalSetup. Every test file
 * starts without users, teams, species and items, so files do not depend on each other's data.
 */
export const createTestApp = async ({ override }: ICreateTestAppOptions = {}) => {
	if (process.env.DATABASE_URL !== inject('databaseUrl')) {
		throw new Error('Integration tests must run against the Testcontainers database');
	}

	const builder = Test.createTestingModule({ imports: [AppModule] });
	const moduleRef = await (override ? override(builder) : builder).compile();
	const app = moduleRef.createNestApplication<NestExpressApplication>({ bodyParser: false });
	configureApp(app);
	await app.init();

	await app.get<Database>(DATABASE).execute(sql`truncate table users, species, items cascade`);
	return app;
};
