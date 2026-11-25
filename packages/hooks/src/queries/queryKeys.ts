import type {
	AdminUsersQuery,
	AnalyticsQuery,
	ArchetypesQuery,
	GamesQuery,
	ImportJobReplaysQuery,
	ImportJobsQuery,
	ItemsQuery,
	MatchesQuery,
	MovesQuery,
	PlannedOpponentsQuery,
	LimitlessTournamentsQuery,
	PokedataTournamentsQuery,
	TournamentsQuery,
	SpeciesQuery,
	TeamsQuery,
} from '@focus-sash/contracts';

export const healthKeys = {
	all: ['health'] as const,
};

export const authProviderKeys = {
	all: ['auth-providers'] as const,
};

export const meKeys = {
	all: ['me'] as const,
	signInMethods: ['me', 'sign-in-methods'] as const,
};

export const adminUserKeys = {
	all: ['admin', 'users'] as const,
	list: (query: Partial<AdminUsersQuery>) => [...adminUserKeys.all, 'list', query] as const,
};

export const dexKeys = {
	all: ['dex'] as const,
	formats: () => [...dexKeys.all, 'formats'] as const,
	species: (query: Partial<SpeciesQuery>) => [...dexKeys.all, 'species', query] as const,
	speciesDetail: (speciesId: string) => [...dexKeys.all, 'species', 'detail', speciesId] as const,
	items: (query: Partial<ItemsQuery>) => [...dexKeys.all, 'items', query] as const,
	moves: (query: Partial<MovesQuery>) => [...dexKeys.all, 'moves', query] as const,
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

export const analyticsKeys = {
	all: ['analytics'] as const,
	section: (
		section: 'overview' | 'usage' | 'matchups' | 'moves' | 'archetypes',
		query: Partial<AnalyticsQuery>
	) => [...analyticsKeys.all, section, query] as const,
	archetypeMatrix: (formatId: string) =>
		[...analyticsKeys.all, 'archetype-matrix', formatId] as const,
};

export const matchKeys = {
	all: ['matches'] as const,
	list: (query: Partial<MatchesQuery>) => [...matchKeys.all, 'list', query] as const,
	detail: (matchId: string) => [...matchKeys.all, 'detail', matchId] as const,
	revisions: (matchId: string) => [...matchKeys.all, 'revisions', matchId] as const,
};

export const gameKeys = {
	all: ['games'] as const,
	list: (query: Partial<GamesQuery>) => [...gameKeys.all, 'list', query] as const,
};

export const archetypeKeys = {
	all: ['archetypes'] as const,
	list: (query: Partial<ArchetypesQuery>) => [...archetypeKeys.all, 'list', query] as const,
	suggestions: (formatId: string) => [...archetypeKeys.all, 'suggestions', formatId] as const,
};

export const plannerKeys = {
	all: ['planner'] as const,
	lists: () => [...plannerKeys.all, 'list'] as const,
	list: (query: Partial<PlannedOpponentsQuery>) => [...plannerKeys.lists(), query] as const,
	detail: (plannedOpponentId: string) => [...plannerKeys.all, 'detail', plannedOpponentId] as const,
};

/** A pokepast.es paste never changes once made: read once, it stays read. */
export const pasteKeys = {
	all: ['pastes'] as const,
	detail: (pasteUrl: string) => [...pasteKeys.all, pasteUrl] as const,
};

export const teamFileKeys = {
	all: ['teamFiles'] as const,
	export: (teamId: string) => [...teamFileKeys.all, 'export', teamId] as const,
};

export const vsRecorderKeys = {
	all: ['vsRecorder'] as const,
	export: (teamId: string) => [...vsRecorderKeys.all, 'export', teamId] as const,
};

export const tournamentKeys = {
	all: ['tournaments'] as const,
	lists: () => [...tournamentKeys.all, 'list'] as const,
	list: (query: Partial<TournamentsQuery>) => [...tournamentKeys.lists(), query] as const,
	detail: (tournamentId: string) => [...tournamentKeys.all, 'detail', tournamentId] as const,
	limitless: (query: Partial<LimitlessTournamentsQuery>) =>
		[...tournamentKeys.all, 'limitless', query] as const,
	pokedata: (query: Partial<PokedataTournamentsQuery>) =>
		[...tournamentKeys.all, 'pokedata', query] as const,
};

/**
 * Everything a finished import, a re-sort of games or a change to the matches can change: the
 * planner lists the matches against each of its teams, a tournament its imported rounds.
 */
export const teamDataKeys = [
	analyticsKeys.all,
	matchKeys.all,
	gameKeys.all,
	plannerKeys.all,
	tournamentKeys.all,
];
