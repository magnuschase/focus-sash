export const VALIDATION_LOCATION = {
	Body: 'body',
	Query: 'query',
	Params: 'params',
} as const;

export type ValidationLocation = (typeof VALIDATION_LOCATION)[keyof typeof VALIDATION_LOCATION];
