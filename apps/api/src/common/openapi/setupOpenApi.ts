import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule, type OpenAPIObject } from '@nestjs/swagger';
import { apiReference } from '@scalar/nestjs-api-reference';
import { cleanupOpenApiDoc } from 'nestjs-zod';
import { ApiErrorDto } from './ApiError.dto';
import { withErrorResponses } from './withErrorResponses';

export const OPENAPI_JSON_PATH = '/api/openapi.json';
export const API_DOCS_PATH = '/api/docs';
const BETTER_AUTH_OPENAPI_PATH = '/api/auth/open-api/generate-schema';

export const createOpenApiDocument = (app: INestApplication): OpenAPIObject => {
	const config = new DocumentBuilder()
		.setTitle('Focus Sash API')
		.setDescription(
			'Pokémon VGC tournament preparation multitool. Authentication endpoints (Better Auth) are listed as a separate source.'
		)
		.setVersion('1.0.0')
		.addCookieAuth('better-auth.session_token')
		.build();
	// cleanupOpenApiDoc turns the Zod DTOs into proper OpenAPI schemas.
	return withErrorResponses(
		cleanupOpenApiDoc(SwaggerModule.createDocument(app, config, { extraModels: [ApiErrorDto] }))
	);
};

/** Serves the OpenAPI document and the Scalar API reference (instead of Swagger UI). */
export const setupOpenApi = (app: INestApplication) => {
	const document = createOpenApiDocument(app);
	const http = app.getHttpAdapter();

	http.get(OPENAPI_JSON_PATH, (_req: unknown, res: { json: (body: unknown) => void }) =>
		res.json(document)
	);
	app.use(
		API_DOCS_PATH,
		apiReference({
			theme: 'purple',
			darkMode: true,
			sources: [
				{ title: 'Focus Sash API', url: OPENAPI_JSON_PATH },
				{ title: 'Auth (Better Auth)', url: BETTER_AUTH_OPENAPI_PATH },
			],
		})
	);
	return document;
};
