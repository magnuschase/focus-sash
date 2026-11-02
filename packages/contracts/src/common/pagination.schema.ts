import { z } from 'zod';

export const MAX_PAGE_SIZE = 100;

/** Query-string pagination shared by every list endpoint (`GET /resources?page=2&pageSize=20`). */
export const PaginationQuerySchema = z.object({
	page: z.coerce.number().int().min(1).default(1),
	pageSize: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(20),
});

export const createPageSchema = <TItem extends z.ZodType>(item: TItem) =>
	z.object({
		items: z.array(item),
		page: z.number().int(),
		pageSize: z.number().int(),
		total: z.number().int(),
	});

export type PaginationQuery = z.infer<typeof PaginationQuerySchema>;
