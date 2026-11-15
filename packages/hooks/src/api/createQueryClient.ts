import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { ApiRequestError } from './ApiRequestError';
import { isSessionRejected } from './isSessionRejected';

export interface ICreateQueryClientOptions {
	/** Called whenever a query or mutation fails because the API no longer accepts the session. */
	onUnauthorized?: () => void | Promise<void>;
	/** How long data no screen uses stays, e.g. longer to keep it for offline use. */
	gcTime?: number;
}

export const createQueryClient = ({ onUnauthorized, gcTime }: ICreateQueryClientOptions = {}) => {
	const handleError = (error: unknown) => {
		if (isSessionRejected(error)) {
			onUnauthorized?.();
		}
	};

	return new QueryClient({
		queryCache: new QueryCache({ onError: handleError }),
		mutationCache: new MutationCache({ onError: handleError }),
		defaultOptions: {
			queries: {
				staleTime: 30_000,
				...(gcTime === undefined ? {} : { gcTime }),
				// Client errors (401, 403, 404, validation) will not fix themselves by retrying.
				retry: (failureCount, error) =>
					!(error instanceof ApiRequestError && error.status < 500) && failureCount < 2,
			},
			// Offline, a change fails at once and says so, instead of waiting unseen for the network.
			mutations: { networkMode: 'always' },
		},
	});
};
