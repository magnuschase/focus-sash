import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Logger } from 'nestjs-pino';
import { WorkerModule } from './worker.module';

/** Standalone Nest application context: no HTTP server, only RabbitMQ consumers and cron jobs. */
const bootstrap = async () => {
	const app = await NestFactory.createApplicationContext(WorkerModule, { bufferLogs: true });
	app.useLogger(app.get(Logger));
	app.enableShutdownHooks();
	app.get(Logger).log('Worker started, waiting for RabbitMQ messages');
};

bootstrap();
