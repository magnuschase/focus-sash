import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import type { IAppRequest } from '../AppRequest.interface';

const REQUEST_ID_PATTERN = /^[\w-]{1,100}$/;

/**
 * Registered on the Express instance before anything else (including the Better Auth handler), so every
 * request has an id that ends up in logs, error bodies and the `X-Request-Id` response header.
 */
export const requestIdMiddleware = (req: Request, res: Response, next: NextFunction) => {
	const incoming = req.header('x-request-id');
	const id = incoming && REQUEST_ID_PATTERN.test(incoming) ? incoming : randomUUID();
	(req as IAppRequest).id = id;
	res.setHeader('X-Request-Id', id);
	next();
};
