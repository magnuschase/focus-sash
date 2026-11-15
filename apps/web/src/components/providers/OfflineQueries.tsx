'use client';

import { useQueryClient } from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import type { ReactNode } from 'react';
import { queryPersister } from '@/lib/offline/queryPersister';

/** How long what the user saw is kept for offline use when the app is not opened again. */
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Keeps the signed-in user's data on this device and brings it back when the app opens, so pages
 * they saw open without a network. Data kept by another build of the app is dropped, since its
 * shape may have changed.
 */
export const OfflineQueries = ({ children }: { children: ReactNode }) => {
	const queryClient = useQueryClient();
	return (
		<PersistQueryClientProvider
			client={queryClient}
			persistOptions={{
				persister: queryPersister,
				maxAge: MAX_AGE_MS,
				buster: process.env.NEXT_PUBLIC_BUILD_ID ?? '',
			}}
		>
			{children}
		</PersistQueryClientProvider>
	);
};
