import { ERROR_CODE } from '@focus-sash/contracts';
import { AppError } from './AppError';

export class ConflictError extends AppError {
	constructor(message = 'Conflict', code: string = ERROR_CODE.Conflict) {
		super(409, code, message);
	}
}
