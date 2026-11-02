'use client';

import { useHealth } from '@focus-sash/hooks';
import { StatusPill } from '@focus-sash/ui';

/** Live API + database status, polled every minute. */
export const ApiStatus = () => {
	const { data, isError, isPending } = useHealth();

	if (isPending) {
		return <StatusPill tone='muted'>api: connecting…</StatusPill>;
	}
	if (isError || data.status !== 'ok') {
		return <StatusPill tone='danger'>api: degraded</StatusPill>;
	}
	return <StatusPill tone='success'>api: online · db {data.database}</StatusPill>;
};
