import type { Request } from 'express';
import type { ISessionUser } from '../auth/SessionUser.interface';

export interface IAppRequest extends Request {
	id: string;
	user?: ISessionUser;
}
