import { ERROR_CODE } from '@focus-sash/contracts';
import express, { type NextFunction, type Request, type Response } from 'express';
import type { IAppRequest } from '../AppRequest.interface';

interface IBodyParserError {
	type: string;
}

const isBodyParserError = (error: unknown): error is IBodyParserError =>
	typeof error === 'object' && error !== null && 'type' in error;

const parseJson = express.json({ limit: '1mb' });
/** A team file holds every match of a team: it may be larger than any other body. */
const parseTeamFile = express.json({ limit: '10mb' });
const TEAM_FILE_IMPORT = '/api/v1/team-files';

/**
 * `express.json()` with errors in the API format (1 MB, 10 MB for a team file). Body parser errors
 * happen before Nest's pipeline, so the global exception filter never sees them.
 */
export const jsonBodyParserMiddleware = (req: Request, res: Response, next: NextFunction) => {
	const parse = req.method === 'POST' && req.path === TEAM_FILE_IMPORT ? parseTeamFile : parseJson;
	parse(req, res, (error?: unknown) => {
		if (!error) {
			next();
			return;
		}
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
	});
};
