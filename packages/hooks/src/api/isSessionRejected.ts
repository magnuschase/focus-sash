import { ERROR_CODE } from '@focus-sash/contracts';
import { ApiRequestError } from './ApiRequestError';

/**
 * True when our API rejected the session (expired, signed out elsewhere, account removed).
 * Better Auth's own 401s (e.g. a wrong password on sign-in) carry other codes and do not match.
 */
export const isSessionRejected = (error: unknown) =>
	error instanceof ApiRequestError &&
	error.status === 401 &&
	error.code === ERROR_CODE.Unauthorized;
