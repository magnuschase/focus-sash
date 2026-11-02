import type { ApiErrorDetail } from '@focus-sash/contracts';
import { AppError } from './AppError';

/** 400 with a domain-specific code (e.g. SPECIES_CLAUSE), for rules that are not plain input validation. */
export class BadRequestError extends AppError {
	constructor(message: string, code: string, details?: ApiErrorDetail[]) {
		super(400, code, message, details);
	}
}
