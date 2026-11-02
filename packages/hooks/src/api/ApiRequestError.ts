import type { ApiErrorDetail } from '@focus-sash/contracts';

/** Thrown by `apiRequest` for every non-2xx response; mirrors the API error body. */
export class ApiRequestError extends Error {
	constructor(
		readonly status: number,
		readonly code: string,
		message: string,
		readonly requestId?: string,
		readonly details: ApiErrorDetail[] = []
	) {
		super(message);
		this.name = 'ApiRequestError';
	}
}
