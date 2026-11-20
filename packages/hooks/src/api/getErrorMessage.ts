import { ERROR_CODE } from '@focus-sash/contracts';
import { ApiRequestError } from './ApiRequestError';

/** How much of a request id a toast shows: enough to find the request in the API's logs. */
const REQUEST_ID_LENGTH = 8;

/**
 * Human-readable message for toasts. Validation errors list each field on its own line; other API
 * errors already carry a complete message (details there are field hints for forms, not for toasts).
 * A server error names its request, to find it in the API's logs; a request that never reached the
 * server says so.
 */
export const getErrorMessage = (error: unknown) => {
	if (error instanceof ApiRequestError) {
		if (error.code === ERROR_CODE.ValidationError && error.details.length > 0) {
			return error.details.map((detail) => `${detail.field}: ${detail.message}`).join('\n');
		}
		return error.status >= 500 && error.requestId
			? `${error.message} (request ${error.requestId.slice(0, REQUEST_ID_LENGTH)})`
			: error.message;
	}
	// What fetch throws when there is no answer at all ("Failed to fetch", "Load failed"…).
	if (error instanceof TypeError) {
		return 'The server could not be reached. Check your connection and try again.';
	}
	if (error instanceof Error) {
		return error.message;
	}
	return 'Something went wrong';
};
