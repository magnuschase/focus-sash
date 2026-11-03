import { z } from 'zod';

/** Query-string list from repeated parameters (`?status=A&status=B`); a single value becomes a list. */
export const createArrayQuerySchema = <TItem extends z.ZodType>(item: TItem) =>
	z.preprocess((value) => (typeof value === 'string' ? [value] : value), z.array(item));
