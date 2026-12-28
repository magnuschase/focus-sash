import { ERROR_CODE } from '@focus-sash/contracts';
import type { NextFunction, Request, Response } from 'express';
import type { IAppRequest } from '../AppRequest.interface';

interface IBodyParserError {
	type: string;
}

const isBodyParserError = (error: unknown): error is IBodyParserError =>
	typeof error === 'object' && error !== null && 'type' in error;

/**
 * Answers a body parser's error in the API format. They happen before Nest's pipeline, so the global
 * exception filter never sees them; anything else goes on to `next`.
 */
export const sendBodyParserError = (
	error: unknown,
	req: Request,
	res: Response,
	next: NextFunction
) => {
	const requestId = (req as IAppRequest).id;
	if (isBodyParserError(error) && error.type === 'entity.parse.failed') {
		res.status(400).json({
			error: {
				code: ERROR_CODE.InvalidJson,
				message: 'Request body contains invalid JSON',
				requestId,
			},
		});
		return;
	}
	if (isBodyParserError(error) && error.type === 'entity.too.large') {
		res.status(413).json({
			error: {
				code: ERROR_CODE.PayloadTooLarge,
				message: 'Request body is too large',
				requestId,
			},
		});
		return;
	}
	next(error);
};
