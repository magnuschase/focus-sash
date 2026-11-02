export const ROUTING_KEY = {
	SystemPing: 'system.ping',
	SystemPong: 'system.pong',
} as const;

export type RoutingKey = (typeof ROUTING_KEY)[keyof typeof ROUTING_KEY];
