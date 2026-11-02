/** Non-2xx response from an external service. */
export class HttpError extends Error {
	constructor(
		readonly url: string,
		readonly status: number,
		message = `HTTP ${status} for ${url}`
	) {
		super(message);
		this.name = 'HttpError';
	}
}
