import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module';
import { configureApp } from './configureApp';
import type { Env } from './config/env.schema';

const bootstrap = async () => {
	const app = await NestFactory.create<NestExpressApplication>(AppModule, {
		bodyParser: false,
		bufferLogs: true,
		// Browsers keep the import progress stream open; without this a restart waits for it forever.
		forceCloseConnections: true,
	});
	app.useLogger(app.get(Logger));
	configureApp(app);

	const port = app.get<ConfigService<Env, true>>(ConfigService).get('API_PORT', { infer: true });
	await app.listen(port);
	app.get(Logger).log(`API listening on http://localhost:${port} (docs: /api/docs)`);
};

bootstrap();
