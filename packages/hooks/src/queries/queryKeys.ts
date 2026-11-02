import type { AdminUsersQuery, SpeciesQuery, TeamsQuery } from '@focus-sash/contracts';

export const healthKeys = {
	all: ['health'] as const,
};

export const meKeys = {
	all: ['me'] as const,
};

export const adminUserKeys = {
	all: ['admin', 'users'] as const,
	list: (query: Partial<AdminUsersQuery>) => [...adminUserKeys.all, 'list', query] as const,
};

export const dexKeys = {
	all: ['dex'] as const,
	formats: () => [...dexKeys.all, 'formats'] as const,
	species: (query: Partial<SpeciesQuery>) => [...dexKeys.all, 'species', query] as const,
};

export const teamKeys = {
	all: ['teams'] as const,
	list: (query: Partial<TeamsQuery>) => [...teamKeys.all, 'list', query] as const,
	detail: (teamId: string) => [...teamKeys.all, 'detail', teamId] as const,
};

export const aliasKeys = {
	all: ['me', 'aliases'] as const,
};
