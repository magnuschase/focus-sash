import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';
import { ApiRequestError } from './ApiRequestError';
import { isSessionRejected } from './isSessionRejected';

export interface ICreateQueryClientOptions {
	/** Called whenever a query or mutation fails because the API no longer accepts the session. */
	onUnauthorized?: () => void | Promise<void>;
}

export const createQueryClient = ({ onUnauthorized }: ICreateQueryClientOptions = {}) => {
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
				// Client errors (401, 403, 404, validation) will not fix themselves by retrying.
				retry: (failureCount, error) =>
					!(error instanceof ApiRequestError && error.status < 500) && failureCount < 2,
			},
		},
	});
};
