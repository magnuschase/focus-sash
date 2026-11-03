import { Global, Module } from '@nestjs/common';
import { JOB_PUBLISHER } from '../src/messaging/messaging.tokens';
import { createFakeJobPublisher } from './fakeJobPublisher';

/** Stands in for MessagingModule: no RabbitMQ connection, jobs are recorded in memory. */
@Global()
@Module({
	providers: [{ provide: JOB_PUBLISHER, useFactory: createFakeJobPublisher }],
	exports: [JOB_PUBLISHER],
})
export class TestMessagingModule {}
