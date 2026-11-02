'use client';

import { ApiRequestError } from '@focus-sash/hooks';
import { Toaster } from '@focus-sash/ui';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';

const createQueryClient = () =>
	new QueryClient({
		defaultOptions: {
			queries: {
				staleTime: 30_000,
				// Client errors (401, 403, 404, validation) will not fix themselves by retrying.
				retry: (failureCount, error) =>
					!(error instanceof ApiRequestError && error.status < 500) && failureCount < 2,
			},
		},
	});

export const Providers = ({ children }: { children: ReactNode }) => {
	const [queryClient] = useState(createQueryClient);
	return (
		<QueryClientProvider client={queryClient}>
			{children}
			<Toaster />
		</QueryClientProvider>
	);
};
