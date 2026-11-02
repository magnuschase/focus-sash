import { z } from 'zod';

/** Query-string boolean: only the literal strings "true" and "false" are accepted. */
export const BooleanQuerySchema = z.enum(['true', 'false']).transform((value) => value === 'true');
