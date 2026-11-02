import { ERROR_CODE } from '@focus-sash/contracts';
import { AppError } from './AppError';

export class ForbiddenError extends AppError {
	constructor(
		message = 'You are not allowed to perform this action',
		code: string = ERROR_CODE.Forbidden
	) {
		super(403, code, message);
	}
}
