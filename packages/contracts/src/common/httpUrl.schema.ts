import { z } from 'zod';

/** A web link the user gives, e.g. a replay or a video: http(s) only, trimmed. */
export const HttpUrlSchema = z
	.string()
	.trim()
	.max(500)
	.pipe(z.url({ protocol: /^https?$/, error: 'A link starting with https://' }));
