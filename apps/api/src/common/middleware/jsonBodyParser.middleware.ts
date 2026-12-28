import express, { type NextFunction, type Request, type Response } from 'express';
import { sendBodyParserError } from './sendBodyParserError';

const parseJson = express.json({ limit: '1mb' });
/** A team file holds every match of a team: it may be larger than any other body. */
const parseTeamFile = express.json({ limit: '10mb' });
const TEAM_FILE_IMPORT = '/api/v1/team-files';

/** `express.json()` with errors in the API format (1 MB, 10 MB for a team file). */
export const jsonBodyParserMiddleware = (req: Request, res: Response, next: NextFunction) => {
	const parse = req.method === 'POST' && req.path === TEAM_FILE_IMPORT ? parseTeamFile : parseJson;
	parse(req, res, (error?: unknown) => {
		if (error) {
			sendBodyParserError(error, req, res, next);
			return;
		}
		next();
	});
};
