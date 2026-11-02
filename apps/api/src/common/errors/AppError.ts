import type { ApiErrorDetail } from '@focus-sash/contracts';

/** Base class for expected errors. Services throw these; the global filter turns them into responses. */
export class AppError extends Error {
	constructor(
		readonly statusCode: number,
		readonly code: string,
		message: string,
		readonly details?: ApiErrorDetail[]
	) {
		super(message);
		this.name = new.target.name;
	}
}
