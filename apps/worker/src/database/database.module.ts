import { Global, Inject, Module, type OnApplicationShutdown } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createDatabase, type IDatabaseConnection } from '@focus-sash/db';
import type { WorkerEnv } from '../config/env.schema';
import { DATABASE, DATABASE_CONNECTION } from './database.tokens';

/** Database connection of the worker; migrations are applied by the API. */
@Global()
@Module({
	providers: [
		{
			provide: DATABASE_CONNECTION,
			inject: [ConfigService],
			useFactory: (config: ConfigService<WorkerEnv, true>): IDatabaseConnection =>
				createDatabase(config.get('DATABASE_URL', { infer: true })),
		},
		{
			provide: DATABASE,
			inject: [DATABASE_CONNECTION],
			useFactory: (connection: IDatabaseConnection) => connection.db,
		},
	],
	exports: [DATABASE],
})
export class DatabaseModule implements OnApplicationShutdown {
	constructor(@Inject(DATABASE_CONNECTION) private readonly connection: IDatabaseConnection) {}

	async onApplicationShutdown() {
		await this.connection.pool.end();
	}
}
