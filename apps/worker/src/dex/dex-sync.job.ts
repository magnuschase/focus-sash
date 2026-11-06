import { Inject, Injectable } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';
import { DexRepository } from './dex.repository';
import { DEX_SOURCE } from './dex.tokens';
import type { IDexSource } from './DexSource.interface';

/**
 * Keeps the dex as Pokémon Showdown has it: species and forms, held items (and which of them
 * Champions has) and moves are synced once a week, so a new form or item needs no admin.
 */
@Injectable()
export class DexSyncJob {
	constructor(
		private readonly dexRepository: DexRepository,
		@Inject(DEX_SOURCE) private readonly source: IDexSource,
		@InjectPinoLogger('DexSyncJob') private readonly logger: PinoLogger
	) {}

	/** Mondays at 04:00 UTC; a failure waits for the next week (or an admin's sync). */
	@Cron('0 4 * * 1', { timeZone: 'UTC' })
	async syncWeekly() {
		try {
			this.logger.info(await this.sync(), 'Synced the dex from Pokémon Showdown');
		} catch (error) {
			this.logger.warn({ err: error }, 'Could not sync the dex from Pokémon Showdown');
		}
	}

	async sync() {
		const [species, items, moves] = await Promise.all([
			this.source.species(),
			this.source.items(),
			this.source.moves(),
		]);
		return this.dexRepository.saveDex({ species, items, moves });
	}
}
