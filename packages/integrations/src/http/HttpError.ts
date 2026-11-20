/** Non-2xx response from an external service. */
export class HttpError extends Error {
	constructor(
		readonly url: string,
		readonly status: number,
		/** What the service said about it, e.g. Limitless's "Tournament is not finished yet." */
		readonly reason: string | null = null
	) {
		super(`HTTP ${status} for ${url}${reason ? `: ${reason}` : ''}`);
		this.name = 'HttpError';
	}
}
