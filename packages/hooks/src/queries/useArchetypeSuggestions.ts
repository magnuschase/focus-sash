import type { ArchetypeSuggestionPage } from '@focus-sash/contracts';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { archetypeKeys } from './queryKeys';

/** Archetypes worth adding in a format, from the user's opponents; read while `enabled`. */
export const useArchetypeSuggestions = (formatId: string, enabled: boolean) =>
	useQuery({
		queryKey: archetypeKeys.suggestions(formatId),
		queryFn: ({ signal }) =>
			apiRequest<ArchetypeSuggestionPage>('/archetypes/suggestions', {
				query: { formatId },
				signal,
			}),
		enabled: enabled && Boolean(formatId),
	});
