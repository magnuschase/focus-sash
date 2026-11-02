import { ApiRequestError } from './ApiRequestError';

/** Human-readable message for toasts; validation errors list their fields. */
export const getErrorMessage = (error: unknown) => {
	if (error instanceof ApiRequestError) {
		if (error.details.length > 0) {
			return error.details.map((detail) => `${detail.field}: ${detail.message}`).join('\n');
		}
		return error.message;
	}
	if (error instanceof Error) {
		return error.message;
	}
	return 'Something went wrong';
};
