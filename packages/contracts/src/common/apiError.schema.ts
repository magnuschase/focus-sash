import { z } from 'zod';
import { VALIDATION_LOCATION } from './ValidationLocation.enum';

export const ApiErrorDetailSchema = z.object({
	location: z.enum(Object.values(VALIDATION_LOCATION)),
	field: z.string(),
	message: z.string(),
});

/** Every non-2xx response of the API has this shape. */
export const ApiErrorSchema = z.object({
	error: z.object({
		code: z.string(),
		message: z.string(),
		details: z.array(ApiErrorDetailSchema).optional(),
		requestId: z.string(),
	}),
});

export type ApiErrorDetail = z.infer<typeof ApiErrorDetailSchema>;
export type ApiError = z.infer<typeof ApiErrorSchema>;
