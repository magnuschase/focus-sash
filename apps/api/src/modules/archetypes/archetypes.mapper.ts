import type { Archetype } from '@focus-sash/contracts';
import type { IArchetypeRecord } from './ArchetypesRepository.interface';

export const toArchetypeResponse = (record: IArchetypeRecord): Archetype => ({
	id: record.id,
	formatIds: record.formatIds,
	name: record.name,
	description: record.description,
	color: record.color,
	preset: record.userId === null,
	tagThreshold: record.tagThreshold,
	groups: record.groups,
	matches: record.matchesByFormat.reduce((total, { matches }) => total + matches, 0),
	matchesByFormat: record.matchesByFormat,
	updatedAt: record.updatedAt.toISOString(),
});
