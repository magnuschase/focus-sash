import { Inject, Injectable } from '@nestjs/common';
import type { Health } from '@focus-sash/contracts';
import type { IClock } from '../../common/clock/Clock.interface';
import { CLOCK } from '../../common/clock/clock.provider';
import { HealthRepository } from './health.repository';

@Injectable()
export class HealthService {
	constructor(
		private readonly healthRepository: HealthRepository,
		@Inject(CLOCK) private readonly clock: IClock
	) {}

	async check(): Promise<Health> {
		const databaseUp = await this.healthRepository.isDatabaseUp();
		return {
			status: databaseUp ? 'ok' : 'degraded',
			database: databaseUp ? 'up' : 'down',
			time: this.clock.now().toISOString(),
		};
	}
}
