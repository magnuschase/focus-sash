export const ERROR_CODE = {
	ValidationError: 'VALIDATION_ERROR',
	InvalidJson: 'INVALID_JSON',
	PayloadTooLarge: 'PAYLOAD_TOO_LARGE',
	Unauthorized: 'UNAUTHORIZED',
	Forbidden: 'FORBIDDEN',
	NotFound: 'NOT_FOUND',
	RouteNotFound: 'ROUTE_NOT_FOUND',
	Conflict: 'CONFLICT',
	InternalError: 'INTERNAL_ERROR',
} as const;

export type ErrorCode = (typeof ERROR_CODE)[keyof typeof ERROR_CODE];
