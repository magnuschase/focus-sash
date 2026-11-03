import { ERROR_CODE, type ApiErrorDetail } from '@focus-sash/contracts';
import { AppError } from './AppError';

export class ConflictError extends AppError {
	constructor(
		message = 'Conflict',
		code: string = ERROR_CODE.Conflict,
		details?: ApiErrorDetail[]
	) {
		super(409, code, message, details);
	}
}
