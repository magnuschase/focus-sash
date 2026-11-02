import { Global, Inject, Module, type OnApplicationShutdown } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createDatabase, runMigrations, type IDatabaseConnection } from '@focus-sash/db';
import type { Env } from '../config/env.schema';
import { DATABASE, DATABASE_CONNECTION } from './database.tokens';

@Global()
@Module({
	providers: [
		{
			provide: DATABASE_CONNECTION,
			inject: [ConfigService],
			useFactory: async (config: ConfigService<Env, true>): Promise<IDatabaseConnection> => {
				const connection = createDatabase(config.get('DATABASE_URL', { infer: true }));
				if (config.get('DB_MIGRATE_ON_BOOT', { infer: true })) {
					await runMigrations(connection.db);
				}
				return connection;
			},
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
