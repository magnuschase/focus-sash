import { ERROR_CODE } from '@focus-sash/contracts';
import { AppError } from './AppError';

export class NotFoundError extends AppError {
	constructor(message = 'Resource not found', code: string = ERROR_CODE.NotFound) {
		super(404, code, message);
	}
}
