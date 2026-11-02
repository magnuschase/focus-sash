import type { ApiError } from '@focus-sash/contracts';
import type { Response } from 'supertest';

export const errorOf = (response: Response) => (response.body as ApiError).error;
