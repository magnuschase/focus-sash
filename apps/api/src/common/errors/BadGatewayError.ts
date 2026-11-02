import { AppError } from './AppError';

/** 502: an external service the request depends on failed or is unreachable. */
export class BadGatewayError extends AppError {
	constructor(message: string, code = 'UPSTREAM_UNAVAILABLE') {
		super(502, code, message);
	}
}
