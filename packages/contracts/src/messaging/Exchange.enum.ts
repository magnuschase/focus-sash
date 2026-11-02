/** RabbitMQ topic exchanges: commands for the worker, and events published back by it. */
export const EXCHANGE = {
	Jobs: 'focus.jobs',
	Events: 'focus.events',
} as const;

export type Exchange = (typeof EXCHANGE)[keyof typeof EXCHANGE];
