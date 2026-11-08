import { getSchemaPath, type OpenAPIObject } from '@nestjs/swagger';
import { ApiErrorDto } from './ApiError.dto';

type PathItem = OpenAPIObject['paths'][string];
type Operation = NonNullable<PathItem['get']>;

const METHODS = ['get', 'put', 'post', 'delete', 'patch'] as const;

const errorResponse = (description: string) => ({
	description,
	content: { 'application/json': { schema: { $ref: getSchemaPath(ApiErrorDto) } } },
});

/** The error responses that follow from what an operation takes and whether it needs a session. */
const errorResponsesOf = ({ parameters = [], requestBody, security = [] }: Operation) => ({
	...((parameters.length > 0 || requestBody) && {
		400: errorResponse('The input is invalid; `details` lists the problems'),
	}),
	...(security.length > 0 && { 401: errorResponse('No valid session: `UNAUTHORIZED`') }),
	...(parameters.some((parameter) => 'in' in parameter && parameter.in === 'path') && {
		404: errorResponse('Not found; what belongs to another user counts as not found'),
	}),
	default: errorResponse('Any other error, in the same format, e.g. `502` from an outside service'),
});

/** Adds to every operation the error responses it can give; those it declares itself stay. */
export const withErrorResponses = (document: OpenAPIObject): OpenAPIObject => ({
	...document,
	paths: Object.fromEntries(
		Object.entries(document.paths).map(([path, item]) => [
			path,
			Object.fromEntries(
				Object.entries(item).map(([key, value]) => {
					const operation = value as Operation;
					return METHODS.some((method) => method === key)
						? [
								key,
								{
									...operation,
									responses: { ...errorResponsesOf(operation), ...operation.responses },
								},
							]
						: [key, value];
				})
			),
		])
	),
});
