import { vi } from 'vitest';
import type { IJobPublisher } from '../src/messaging/JobPublisher.interface';

/** Records published jobs instead of sending them to RabbitMQ; `mockRejectedValueOnce` simulates an outage. */
export const createFakeJobPublisher = () => ({
	publish: vi.fn<IJobPublisher['publish']>(() => Promise.resolve()),
});

export type FakeJobPublisher = ReturnType<typeof createFakeJobPublisher>;
