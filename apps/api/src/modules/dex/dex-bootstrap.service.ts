import { Injectable, type OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';
import type { Env } from '../../config/env.schema';
import { DexService } from './dex.service';

/**
 * Species and items are reference data every team needs, so a database missing either syncs them from
 * Showdown on startup. Runs in the background and never blocks or fails the boot; the admin panel can retry.
 */
@Injectable()
export class DexBootstrapService implements OnApplicationBootstrap {
	constructor(
		private readonly dexService: DexService,
		private readonly config: ConfigService<Env, true>,
		@InjectPinoLogger('DexBootstrapService') private readonly logger: PinoLogger
	) {}

	onApplicationBootstrap() {
		if (this.config.get('DEX_SYNC_ON_BOOT', { infer: true })) {
			this.syncIfEmpty();
		}
	}

	private async syncIfEmpty() {
		try {
			if (!(await this.dexService.needsSync())) {
				return;
			}
			const { species, items } = await this.dexService.syncDex();
			this.logger.info({ species, items }, 'Dex was incomplete: synced from Pokémon Showdown');
		} catch (error) {
			this.logger.warn(
				{ err: error },
				'Could not sync the dex on startup; retry from the admin panel'
			);
		}
	}
}
