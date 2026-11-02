import type { AdminUsersQuery } from '@focus-sash/contracts';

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
