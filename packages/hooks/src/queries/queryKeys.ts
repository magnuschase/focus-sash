import type {
	AdminUsersQuery,
	AnalyticsQuery,
	GamesQuery,
	MatchesQuery,
	ImportJobReplaysQuery,
	ImportJobsQuery,
	SpeciesQuery,
	TeamsQuery,
} from '@focus-sash/contracts';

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

export const importKeys = {
	all: ['imports'] as const,
	lists: () => [...importKeys.all, 'list'] as const,
	list: (query: Partial<ImportJobsQuery>) => [...importKeys.lists(), query] as const,
	detail: (jobId: string) => [...importKeys.all, 'detail', jobId] as const,
	replayLists: (jobId: string) => [...importKeys.detail(jobId), 'replays'] as const,
	replays: (jobId: string, query: Partial<ImportJobReplaysQuery>) =>
		[...importKeys.replayLists(jobId), query] as const,
};

export const pasrsKeys = {
	all: ['pasrs'] as const,
	report: (teamId: string) => [...pasrsKeys.all, 'report', teamId] as const,
};

export const analyticsKeys = {
	all: ['analytics'] as const,
	section: (section: 'overview' | 'usage' | 'matchups' | 'moves', query: Partial<AnalyticsQuery>) =>
		[...analyticsKeys.all, section, query] as const,
};

export const matchKeys = {
	all: ['matches'] as const,
	list: (query: Partial<MatchesQuery>) => [...matchKeys.all, 'list', query] as const,
};

export const gameKeys = {
	all: ['games'] as const,
	list: (query: Partial<GamesQuery>) => [...gameKeys.all, 'list', query] as const,
};

/** Everything a finished import or a re-sort of games can change. */
export const teamDataKeys = [pasrsKeys.all, analyticsKeys.all, matchKeys.all, gameKeys.all];
