/** Better Auth's codes the pages have something of their own to say about, instead of a toast. */
export const AUTH_ERROR_CODE = {
	/** The right password, for an account whose address is not confirmed. */
	EmailNotVerified: 'EMAIL_NOT_VERIFIED',
	/** A link that was used, expired or never existed. */
	InvalidToken: 'INVALID_TOKEN',
	/** A confirmation link past its time. */
	TokenExpired: 'TOKEN_EXPIRED',
} as const;

export type AuthErrorCode = (typeof AUTH_ERROR_CODE)[keyof typeof AUTH_ERROR_CODE];
