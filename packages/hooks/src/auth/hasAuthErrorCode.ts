import { ApiRequestError } from '../api/ApiRequestError';

/** Whether a failed auth request carries this Better Auth code, e.g. `EMAIL_NOT_VERIFIED`. */
export const hasAuthErrorCode = (error: unknown, code: string) =>
	error instanceof ApiRequestError && error.code === code;
