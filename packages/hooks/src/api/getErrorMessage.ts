import { ERROR_CODE } from '@focus-sash/contracts';
import { ApiRequestError } from './ApiRequestError';

/**
 * Human-readable message for toasts. Validation errors list each field on its own line; other API
 * errors already carry a complete message (details there are field hints for forms, not for toasts).
 */
export const getErrorMessage = (error: unknown) => {
	if (error instanceof ApiRequestError) {
		if (error.code === ERROR_CODE.ValidationError && error.details.length > 0) {
			return error.details.map((detail) => `${detail.field}: ${detail.message}`).join('\n');
		}
		return error.message;
	}
	if (error instanceof Error) {
		return error.message;
	}
	return 'Something went wrong';
};
