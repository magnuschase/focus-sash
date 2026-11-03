/** Publishes events for the API; RabbitMQ in production, a fake in tests. */
export const EVENT_PUBLISHER = Symbol('EVENT_PUBLISHER');
