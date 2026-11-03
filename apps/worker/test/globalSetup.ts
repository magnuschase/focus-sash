import { PostgreSqlContainer } from '@testcontainers/postgresql';
import type { TestProject } from 'vitest/node';

declare module 'vitest' {
	// Module augmentation: the name is defined by Vitest.
	// eslint-disable-next-line @typescript-eslint/naming-convention
	export interface ProvidedContext {
		databaseUrl: string;
	}
}

const setup = async (project: TestProject) => {
	const container = await new PostgreSqlContainer('postgres:16-alpine').start();
	project.provide('databaseUrl', container.getConnectionUri());

	return async () => {
		await container.stop();
	};
};

export default setup;
