import { Inject, Injectable } from '@nestjs/common';
import type { CreatePlayerAlias, PlayerAlias } from '@focus-sash/contracts';
import { isUniqueViolation } from '../../common/database/isUniqueViolation';
import { ConflictError } from '../../common/errors/ConflictError';
import { NotFoundError } from '../../common/errors/NotFoundError';
import { toPlayerAliasResponse } from './aliases.mapper';
import { ALIASES_REPOSITORY } from './aliases.tokens';
import type { IAliasesRepository } from './AliasesRepository.interface';

export const MAX_ALIASES_PER_PLATFORM = 10;

@Injectable()
export class AliasesService {
	constructor(@Inject(ALIASES_REPOSITORY) private readonly aliasesRepository: IAliasesRepository) {}

	async list(userId: string): Promise<PlayerAlias[]> {
		return (await this.aliasesRepository.findAll(userId)).map(toPlayerAliasResponse);
	}

	/** Business rules: at most 10 names per platform, and no duplicates (case-insensitive). */
	async create(userId: string, alias: CreatePlayerAlias): Promise<PlayerAlias> {
		if (
			(await this.aliasesRepository.countByPlatform(userId, alias.platform)) >=
			MAX_ALIASES_PER_PLATFORM
		) {
			throw new ConflictError(
				`You can save at most ${MAX_ALIASES_PER_PLATFORM} names per platform`,
				'ALIAS_LIMIT'
			);
		}
		try {
			return toPlayerAliasResponse(await this.aliasesRepository.create(userId, alias));
		} catch (error) {
			if (isUniqueViolation(error, 'player_aliases_user_platform_handle_unique')) {
				throw new ConflictError(
					`"${alias.handle}" is already saved for this platform`,
					'ALIAS_EXISTS'
				);
			}
			throw error;
		}
	}

	async delete(userId: string, aliasId: string): Promise<void> {
		if (!(await this.aliasesRepository.delete(userId, aliasId))) {
			throw new NotFoundError('Alias not found', 'ALIAS_NOT_FOUND');
		}
	}
}
