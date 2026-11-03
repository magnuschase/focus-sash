import type { Archetype } from '@focus-sash/contracts';
import type { IArchetypeRecord } from './ArchetypesRepository.interface';

export const toArchetypeResponse = (record: IArchetypeRecord): Archetype => ({
	id: record.id,
	formatId: record.formatId,
	name: record.name,
	description: record.description,
	preset: record.userId === null,
	tagThreshold: record.tagThreshold,
	species: record.species.map(({ speciesId, name, spriteId, weight }) => ({
		mon: { speciesId, name, spriteId },
		weight,
	})),
	matches: record.matches,
	updatedAt: record.updatedAt.toISOString(),
});
