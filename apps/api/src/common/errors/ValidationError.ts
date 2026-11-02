import { ERROR_CODE, type ApiErrorDetail } from '@focus-sash/contracts';
import { AppError } from './AppError';

export class ValidationError extends AppError {
	constructor(details: ApiErrorDetail[], message = 'Validation failed') {
		super(400, ERROR_CODE.ValidationError, message, details);
	}
}
