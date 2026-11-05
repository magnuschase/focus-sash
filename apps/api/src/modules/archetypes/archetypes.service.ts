import { Inject, Injectable } from '@nestjs/common';
import {
	USER_ROLE,
	VALIDATION_LOCATION,
	type Archetype,
	type ArchetypePage,
	type ArchetypesQuery,
	type SaveArchetype,
} from '@focus-sash/contracts';
import { isUniqueViolation } from '@focus-sash/db';
import type { ISessionUser } from '../../auth/SessionUser.interface';
import { BadRequestError } from '../../common/errors/BadRequestError';
import { ConflictError } from '../../common/errors/ConflictError';
import { ForbiddenError } from '../../common/errors/ForbiddenError';
import { NotFoundError } from '../../common/errors/NotFoundError';
import { toArchetypeResponse } from './archetypes.mapper';
import { ARCHETYPES_REPOSITORY } from './archetypes.tokens';
import type { IArchetypeRecord, IArchetypesRepository } from './ArchetypesRepository.interface';

const NAME_TAKEN = 'archetypes_owner_format_name_unique';

/**
 * Archetypes: kinds of opposing team, each told by its Pokémon and their weights. Business rule 7:
 * every change tags the matches it can tag again; presets, which every user has, are changed by
 * admins only.
 */
@Injectable()
export class ArchetypesService {
	constructor(
		@Inject(ARCHETYPES_REPOSITORY) private readonly archetypesRepository: IArchetypesRepository
	) {}

	async list(user: ISessionUser, query: ArchetypesQuery): Promise<ArchetypePage> {
		const { items, total } = await this.archetypesRepository.findPage(user.id, query);
		return {
			items: items.map(toArchetypeResponse),
			page: query.page,
			pageSize: query.pageSize,
			total,
		};
	}

	async create(user: ISessionUser, { preset, ...input }: SaveArchetype): Promise<Archetype> {
		if (preset && user.role !== USER_ROLE.Admin) {
			throw new ForbiddenError('Only admins can add presets.', 'PRESET_ADMIN_ONLY');
		}
		await this.assertValid(input);
		const archetypeId = await this.saving(() =>
			this.archetypesRepository.create(input, preset ? null : user.id)
		);
		return this.get(user, archetypeId);
	}

	async update(
		user: ISessionUser,
		archetypeId: string,
		{ preset: _preset, ...input }: SaveArchetype
	): Promise<Archetype> {
		const archetype = await this.editable(user, archetypeId);
		await this.assertValid(input);
		await this.saving(() => this.archetypesRepository.update(archetypeId, input, archetype.userId));
		return this.get(user, archetypeId);
	}

	async delete(user: ISessionUser, archetypeId: string) {
		await this.editable(user, archetypeId);
		await this.archetypesRepository.delete(archetypeId);
	}

	private async get(user: ISessionUser, archetypeId: string) {
		const record = await this.archetypesRepository.findOne(user.id, archetypeId);
		if (!record) {
			throw new NotFoundError('Archetype not found', 'ARCHETYPE_NOT_FOUND');
		}
		return toArchetypeResponse(record);
	}

	/** The archetype, when the user may change it: their own, or a preset for an admin. */
	private async editable(user: ISessionUser, archetypeId: string): Promise<IArchetypeRecord> {
		const record = await this.archetypesRepository.findOne(user.id, archetypeId);
		if (!record) {
			throw new NotFoundError('Archetype not found', 'ARCHETYPE_NOT_FOUND');
		}
		if (record.userId === null && user.role !== USER_ROLE.Admin) {
			throw new ForbiddenError('Only admins can change presets.', 'PRESET_ADMIN_ONLY');
		}
		return record;
	}

	private async assertValid({ formatId, groups }: Omit<SaveArchetype, 'preset'>) {
		if (!(await this.archetypesRepository.formatExists(formatId))) {
			throw new BadRequestError('No such format', 'FORMAT_NOT_FOUND', [
				{ location: VALIDATION_LOCATION.Body, field: 'formatId', message: 'No such format' },
			]);
		}
		const entries = groups.flatMap((group, row) =>
			group.speciesIds.map((speciesId, at) => ({
				speciesId,
				field: `groups.${row}.speciesIds.${at}`,
			}))
		);
		const known = new Set(
			await this.archetypesRepository.findKnownSpecies(entries.map((entry) => entry.speciesId))
		);
		const unknown = entries.filter((entry) => !known.has(entry.speciesId));
		if (unknown.length) {
			throw new BadRequestError(
				`Unknown Pokémon: ${unknown.map((entry) => entry.speciesId).join(', ')}`,
				'UNKNOWN_SPECIES',
				unknown.map(({ field }) => ({
					location: VALIDATION_LOCATION.Body,
					field,
					message: 'Not a Pokémon of the dex',
				}))
			);
		}
	}

	/** Runs a save; a name taken by another archetype of the same owner and format is refused. */
	private async saving<T>(save: () => Promise<T>) {
		try {
			return await save();
		} catch (error) {
			if (isUniqueViolation(error, NAME_TAKEN)) {
				throw new ConflictError(
					'An archetype of this format already has that name.',
					'ARCHETYPE_NAME_TAKEN'
				);
			}
			throw error;
		}
	}
}
