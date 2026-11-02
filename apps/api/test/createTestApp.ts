import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { inject } from 'vitest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configureApp';

/** Boots the real AppModule against the Testcontainers Postgres started in globalSetup. */
export const createTestApp = async () => {
	if (process.env.DATABASE_URL !== inject('databaseUrl')) {
		throw new Error('Integration tests must run against the Testcontainers database');
	}

	const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
	const app = moduleRef.createNestApplication<NestExpressApplication>({ bodyParser: false });
	configureApp(app);
	await app.init();
	return app;
};
