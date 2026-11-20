import { ApiErrorSchema } from '@focus-sash/contracts';
import { ApiRequestError } from './ApiRequestError';
import { buildQueryString, type QueryParams } from './buildQueryString';

/** All API calls go through the Next.js rewrite, so paths are same-origin (`/api/v1/...`). */
export const API_BASE_PATH = '/api/v1';

export interface IApiRequestOptions {
	method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
	query?: QueryParams;
	body?: unknown;
	signal?: AbortSignal;
}

const toApiRequestError = async (response: Response) => {
	const payload: unknown = await response.json().catch(() => null);
	const parsed = ApiErrorSchema.safeParse(payload);
	if (parsed.success) {
		const { code, message, requestId, details } = parsed.data.error;
		return new ApiRequestError(response.status, code, message, requestId, details);
	}
	// Not the API's own answer, e.g. a page of Cloudflare's or of the web server: only its status
	// tells what happened (its status text is empty over HTTP/2).
	return new ApiRequestError(
		response.status,
		`HTTP_${response.status}`,
		`The server answered with HTTP ${response.status} instead of the app's answer. Try again in a moment.`
	);
};

export const apiRequest = async <TResponse>(
	path: string,
	{ method = 'GET', query, body, signal }: IApiRequestOptions = {}
): Promise<TResponse> => {
	const response = await fetch(`${API_BASE_PATH}${path}${buildQueryString(query)}`, {
		method,
		signal,
		credentials: 'include',
		headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
		body: body === undefined ? undefined : JSON.stringify(body),
	});

	if (!response.ok) {
		throw await toApiRequestError(response);
	}
	if (response.status === 204) {
		return undefined as TResponse;
	}
	return (await response.json()) as TResponse;
};
