import { HttpException } from '@nestjs/common';
import { ERROR_CODE, type ApiError } from '@focus-sash/contracts';
import { AppError } from './AppError';

export interface IErrorResponse {
	status: number;
	body: ApiError;
}

const CODE_BY_STATUS: Record<number, string> = {
	400: ERROR_CODE.ValidationError,
	401: ERROR_CODE.Unauthorized,
	403: ERROR_CODE.Forbidden,
	404: ERROR_CODE.NotFound,
	409: ERROR_CODE.Conflict,
	413: ERROR_CODE.PayloadTooLarge,
};

// Nest's router answers unknown routes with `NotFoundException('Cannot GET /path')`.
const UNKNOWN_ROUTE = /^Cannot (\w+) (\S+)$/;

/** Maps anything thrown inside the request pipeline to the API error format. Unknown errors become 500. */
export const toErrorResponse = (exception: unknown, requestId: string): IErrorResponse => {
	if (exception instanceof AppError) {
		return {
			status: exception.statusCode,
			body: {
				error: {
					code: exception.code,
					message: exception.message,
					...(exception.details ? { details: exception.details } : {}),
					requestId,
				},
			},
		};
	}

	if (exception instanceof HttpException) {
		const status = exception.getStatus();
		const route = UNKNOWN_ROUTE.exec(exception.message);
		if (status === 404 && route) {
			return {
				status,
				body: {
					error: {
						code: ERROR_CODE.RouteNotFound,
						message: `Route ${route[1]} ${route[2]} not found`,
						requestId,
					},
				},
			};
		}
		return {
			status,
			body: {
				error: {
					code: CODE_BY_STATUS[status] ?? `HTTP_${status}`,
					message: exception.message,
					requestId,
				},
			},
		};
	}

	return {
		status: 500,
		body: {
			error: { code: ERROR_CODE.InternalError, message: 'Internal server error', requestId },
		},
	};
};
