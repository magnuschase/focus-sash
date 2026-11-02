import type { NestExpressApplication } from '@nestjs/platform-express';
import { ConfigService } from '@nestjs/config';
import { toNodeHandler } from 'better-auth/node';
import express from 'express';
import type { Auth } from './auth/auth.factory';
import { AUTH } from './auth/auth.tokens';
import { jsonBodyParserMiddleware } from './common/middleware/jsonBodyParser.middleware';
import { requestIdMiddleware } from './common/middleware/requestId.middleware';
import { setupOpenApi } from './common/openapi/setupOpenApi';
import type { Env } from './config/env.schema';

export const API_PREFIX = 'api/v1';

/**
 * Shared by main.ts and the integration tests. The app must be created with `bodyParser: false`:
 * Better Auth reads the raw request body, so its handler is mounted before the JSON parser.
 */
export const configureApp = (app: NestExpressApplication) => {
	const config = app.get<ConfigService<Env, true>>(ConfigService);
	const auth = app.get<Auth>(AUTH);

	app.use(requestIdMiddleware);
	app.getHttpAdapter().getInstance().all('/api/auth/*splat', toNodeHandler(auth));
	app.use(jsonBodyParserMiddleware);
	app.use(express.urlencoded({ extended: false }));

	app.enableCors({ origin: config.get('WEB_ORIGIN', { infer: true }), credentials: true });
	app.setGlobalPrefix(API_PREFIX);
	app.enableShutdownHooks();
	setupOpenApi(app);
	return app;
};
