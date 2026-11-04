export const ROUTING_KEY = {
	SystemPing: 'system.ping',
	SystemPong: 'system.pong',
	/** API → worker: run an import job ({ jobId }). */
	ImportShowdown: 'import.showdown',
	/** API → worker: run a tournament import job ({ jobId }). */
	ImportLimitless: 'import.limitless',
	/** Worker → API: an import job changed (progress, finished). */
	ImportProgress: 'import.progress',
} as const;

export type RoutingKey = (typeof ROUTING_KEY)[keyof typeof ROUTING_KEY];
