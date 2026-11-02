import type { ZodType } from 'zod';
import { HttpError } from './HttpError';

export const USER_AGENT = 'FocusSash/0.1 (+https://focus-sash.com)';

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export interface IFetchJsonOptions {
	fetchImpl?: FetchLike;
	timeoutMs?: number;
	/** Extra attempts after the first one, only for network errors and 5xx / 429 responses. */
	retries?: number;
	retryDelayMs?: number;
}

const isRetryable = (error: unknown) =>
	!(error instanceof HttpError) || error.status >= 500 || error.status === 429;

const isValidationError = (error: unknown) => error instanceof Error && error.name === 'ZodError';

const wait = (ms: number) =>
	new Promise<void>((resolve) => {
		setTimeout(resolve, ms);
	});

/**
 * GETs `url` and reads the body with `read`. Retries transient failures with exponential back-off;
 * never retries 4xx (except 429) or a body that fails validation.
 */
const fetchWithRetry = async <T>(
	url: string,
	accept: string,
	read: (response: Response) => Promise<T>,
	{ fetchImpl = fetch, timeoutMs = 15_000, retries = 2, retryDelayMs = 500 }: IFetchJsonOptions
): Promise<T> => {
	let lastError: unknown;
	for (let attempt = 0; attempt <= retries; attempt++) {
		if (attempt > 0) {
			// eslint-disable-next-line no-await-in-loop -- attempts are sequential by design
			await wait(retryDelayMs * 2 ** (attempt - 1));
		}
		try {
			// eslint-disable-next-line no-await-in-loop -- attempts are sequential by design
			const response = await fetchImpl(url, {
				headers: { Accept: accept, 'User-Agent': USER_AGENT },
				signal: AbortSignal.timeout(timeoutMs),
			});
			if (!response.ok) {
				throw new HttpError(url, response.status);
			}
			// eslint-disable-next-line no-await-in-loop -- attempts are sequential by design
			return await read(response);
		} catch (error) {
			lastError = error;
			if (!isRetryable(error) || isValidationError(error)) {
				throw error;
			}
		}
	}
	throw lastError;
};

/** GETs a JSON document and validates it with `schema`. */
export const fetchJson = <T>(url: string, schema: ZodType<T>, options: IFetchJsonOptions = {}) =>
	fetchWithRetry(
		url,
		'application/json',
		async (response) => schema.parse(await response.json()),
		options
	);

/** GETs a text document (e.g. a JavaScript data file). */
export const fetchText = (url: string, options: IFetchJsonOptions = {}) =>
	fetchWithRetry(url, 'text/plain, */*', (response) => response.text(), options);
