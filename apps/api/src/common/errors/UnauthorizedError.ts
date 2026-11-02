import { ERROR_CODE } from '@focus-sash/contracts';
import { AppError } from './AppError';

export class UnauthorizedError extends AppError {
	constructor(message = 'Authentication required', code: string = ERROR_CODE.Unauthorized) {
		super(401, code, message);
	}
}
