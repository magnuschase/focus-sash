import { Inject, Injectable, type OnApplicationBootstrap } from '@nestjs/common';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';
import { DATABASE_MIGRATED } from '../../database/database.tokens';
import { ARCHETYPES_REPOSITORY } from './archetypes.tokens';
import type { IArchetypesRepository } from './ArchetypesRepository.interface';

/**
 * A migration may change which matches an archetype applies to, but scoring them is not SQL's job:
 * once migrations were applied on startup, every match is tagged again (business rule 7). Runs in the
 * background and never blocks or fails the boot; the weekly dex sync tags them again too.
 */
@Injectable()
export class ArchetypesBootstrapService implements OnApplicationBootstrap {
	constructor(
		@Inject(ARCHETYPES_REPOSITORY) private readonly archetypesRepository: IArchetypesRepository,
		@Inject(DATABASE_MIGRATED) private readonly migrated: boolean,
		@InjectPinoLogger('ArchetypesBootstrapService') private readonly logger: PinoLogger
	) {}

	onApplicationBootstrap() {
		if (this.migrated) {
			this.retag();
		}
	}

	private async retag() {
		try {
			const users = await this.archetypesRepository.retagAllMatches();
			this.logger.info({ users }, 'Migrations applied: tagged every match again');
		} catch (error) {
			this.logger.warn({ err: error }, 'Could not tag the matches again after migrating');
		}
	}
}
