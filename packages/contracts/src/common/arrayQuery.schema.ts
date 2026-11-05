import { z } from 'zod';

/**
 * Query-string list from repeated parameters (`?status=A&status=B`); a single value becomes a list.
 * At most `max` values when given.
 */
export const createArrayQuerySchema = <TItem extends z.ZodType>(item: TItem, max?: number) =>
	z.preprocess(
		(value) => (typeof value === 'string' ? [value] : value),
		max === undefined ? z.array(item) : z.array(item).max(max)
	);
