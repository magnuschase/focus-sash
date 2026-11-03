/** Publishes commands for the worker; RabbitMQ in production, an in-memory fake in tests. */
export const JOB_PUBLISHER = Symbol('JOB_PUBLISHER');
