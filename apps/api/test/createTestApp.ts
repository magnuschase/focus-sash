import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test, type TestingModuleBuilder } from '@nestjs/testing';
import { sql } from 'drizzle-orm';
import type { Database } from '@focus-sash/db';
import { inject } from 'vitest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configureApp';
import { DATABASE } from '../src/database/database.tokens';
import { MAILER } from '../src/mail/mail.tokens';
import { MessagingModule } from '../src/messaging/messaging.module';
import { fakeMailer } from './fakeMailer';
import { TestMessagingModule } from './TestMessagingModule';

export interface ICreateTestAppOptions {
	/** Swap providers, e.g. external data sources, before the module is compiled. */
	override?: (builder: TestingModuleBuilder) => TestingModuleBuilder;
	/** Connect to the Testcontainers RabbitMQ instead of recording jobs in memory. */
	rabbitmq?: boolean;
}

/**
 * Boots the real AppModule against the Testcontainers Postgres started in globalSetup, with RabbitMQ
 * replaced by an in-memory publisher (`app.get(JOB_PUBLISHER)`) unless `rabbitmq` is set, and
 * e-mail kept in memory (`fakeMailer`). Every test file starts without users, teams, species, items,
 * tournaments and cached replays, so files do not depend on each other's data.
 */
export const createTestApp = async ({ override, rabbitmq = false }: ICreateTestAppOptions = {}) => {
	if (process.env.DATABASE_URL !== inject('databaseUrl')) {
		throw new Error('Integration tests must run against the Testcontainers database');
	}

	const testing = Test.createTestingModule({ imports: [AppModule] })
		.overrideProvider(MAILER)
		.useValue(fakeMailer);
	const builder = rabbitmq
		? testing
		: testing.overrideModule(MessagingModule).useModule(TestMessagingModule);
	const moduleRef = await (override ? override(builder) : builder).compile();
	const app = moduleRef.createNestApplication<NestExpressApplication>({ bodyParser: false });
	configureApp(app);
	await app.init();

	await app
		.get<Database>(DATABASE)
		.execute(sql`truncate table users, species, items, replays, tournaments cascade`);
	return app;
};
