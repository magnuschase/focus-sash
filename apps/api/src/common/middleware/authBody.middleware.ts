import express, { type NextFunction, type Request, type Response } from 'express';
import { sendBodyParserError } from './sendBodyParserError';

/** Far more than any sign-up, sign-in or password reset needs. */
const readText = express.text({ type: () => true, limit: '100kb' });

/**
 * Reads the bodies meant for Better Auth, which takes them of any size when it reads them itself. They
 * stay text: it parses them as if it had read them.
 */
export const authBodyMiddleware = (req: Request, res: Response, next: NextFunction) => {
	readText(req, res, (error?: unknown) => {
		if (error) {
			sendBodyParserError(error, req, res, next);
			return;
		}
		next();
	});
};
