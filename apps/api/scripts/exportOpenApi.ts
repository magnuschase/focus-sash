import 'reflect-metadata';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/configureApp';
import { createOpenApiDocument } from '../src/common/openapi/setupOpenApi';

/** Writes apps/api/openapi.json (the copy kept in the repository) without starting the server. */
const exportOpenApi = async () => {
	const app = await NestFactory.create<NestExpressApplication>(AppModule, {
		bodyParser: false,
		logger: false,
	});
	configureApp(app);
	const target = path.resolve(__dirname, '../../openapi.json');
	writeFileSync(target, `${JSON.stringify(createOpenApiDocument(app), null, '\t')}\n`);
	await app.close();
	process.stdout.write(`OpenAPI document written to ${target}\n`);
};

exportOpenApi();
