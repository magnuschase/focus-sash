import { PostgreSqlContainer } from '@testcontainers/postgresql';
import { RabbitMQContainer } from '@testcontainers/rabbitmq';
import type { TestProject } from 'vitest/node';

declare module 'vitest' {
	// Module augmentation: the name is defined by Vitest.
	// eslint-disable-next-line @typescript-eslint/naming-convention
	export interface ProvidedContext {
		databaseUrl: string;
		rabbitmqUrl: string;
	}
}

const setup = async (project: TestProject) => {
	const [postgres, rabbitmq] = await Promise.all([
		new PostgreSqlContainer('postgres:16-alpine').start(),
		new RabbitMQContainer('rabbitmq:4-management-alpine').start(),
	]);
	project.provide('databaseUrl', postgres.getConnectionUri());
	project.provide('rabbitmqUrl', rabbitmq.getAmqpUrl());

	return async () => {
		await Promise.all([postgres.stop(), rabbitmq.stop()]);
	};
};

export default setup;
