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

const wait = (ms: number) =>
	new Promise<void>((resolve) => {
		setTimeout(resolve, ms);
	});

/**
 * GETs a JSON document and validates it with `schema`. Retries transient failures with
 * exponential back-off; never retries 4xx (except 429) or a response that fails validation.
 */
export const fetchJson = async <T>(
	url: string,
	schema: ZodType<T>,
	{ fetchImpl = fetch, timeoutMs = 15_000, retries = 2, retryDelayMs = 500 }: IFetchJsonOptions = {}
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
				headers: { Accept: 'application/json', 'User-Agent': USER_AGENT },
				signal: AbortSignal.timeout(timeoutMs),
			});
			if (!response.ok) {
				throw new HttpError(url, response.status);
			}
			// eslint-disable-next-line no-await-in-loop -- attempts are sequential by design
			return schema.parse(await response.json());
		} catch (error) {
			lastError = error;
			if (!isRetryable(error) || (error instanceof Error && error.name === 'ZodError')) {
				throw error;
			}
		}
	}
	throw lastError;
};
