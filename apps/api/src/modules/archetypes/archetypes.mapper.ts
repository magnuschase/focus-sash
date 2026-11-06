import type { Archetype } from '@focus-sash/contracts';
import type { IArchetypeRecord } from './ArchetypesRepository.interface';

export const toArchetypeResponse = (record: IArchetypeRecord): Archetype => ({
	id: record.id,
	formatId: record.formatId,
	name: record.name,
	description: record.description,
	color: record.color,
	preset: record.userId === null,
	tagThreshold: record.tagThreshold,
	groups: record.groups,
	matches: record.matches,
	updatedAt: record.updatedAt.toISOString(),
});
