import { AppError } from './AppError';

/** 503: the request is valid but a prerequisite (data, dependency) is not ready yet. */
export class ServiceUnavailableError extends AppError {
	constructor(message: string, code: string) {
		super(503, code, message);
	}
}
