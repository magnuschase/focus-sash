import { escapeLike } from './escapeLike';

/**
 * A LIKE pattern for every word of a search, so a text holding each of them matches whatever their
 * order and whatever lies between them ("umbrenews r6" finds "UmbreNews #37 · Swiss R6").
 */
export const wordPatterns = (search: string) =>
	search
		.split(/\s+/)
		.filter(Boolean)
		.map((word) => `%${escapeLike(word)}%`);
