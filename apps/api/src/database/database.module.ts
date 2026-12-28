import { Global, Inject, Module, type OnApplicationShutdown } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createDatabase, runMigrations, type IDatabaseConnection } from '@focus-sash/db';
import type { Env } from '../config/env.schema';
import { DATABASE, DATABASE_CONNECTION, DATABASE_MIGRATED } from './database.tokens';

interface IMigratedConnection extends IDatabaseConnection {
	/** Whether it had migrations to apply. */
	migrated: boolean;
}

@Global()
@Module({
	providers: [
		{
			provide: DATABASE_CONNECTION,
			inject: [ConfigService],
			useFactory: async (config: ConfigService<Env, true>): Promise<IMigratedConnection> => {
				const connection = createDatabase(config.get('DATABASE_URL', { infer: true }));
				const migrated =
					config.get('DB_MIGRATE_ON_BOOT', { infer: true }) && (await runMigrations(connection.db));
				return { ...connection, migrated };
			},
		},
		{
			provide: DATABASE,
			inject: [DATABASE_CONNECTION],
			useFactory: (connection: IDatabaseConnection) => connection.db,
		},
		{
			provide: DATABASE_MIGRATED,
			inject: [DATABASE_CONNECTION],
			useFactory: (connection: IMigratedConnection) => connection.migrated,
		},
	],
	exports: [DATABASE, DATABASE_MIGRATED],
})
export class DatabaseModule implements OnApplicationShutdown {
	constructor(@Inject(DATABASE_CONNECTION) private readonly connection: IDatabaseConnection) {}

	async onApplicationShutdown() {
		await this.connection.pool.end();
	}
}
