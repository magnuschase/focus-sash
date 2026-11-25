import type { ParsedPaste } from '@focus-sash/contracts';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { pasteKeys } from './queryKeys';

/**
 * The team a pokepast.es link holds, e.g. to tell what changed since it; none without a link. A
 * paste never changes, so it is read once and kept.
 */
export const usePokepaste = (pasteUrl: string | null) =>
	useQuery({
		queryKey: pasteKeys.detail(pasteUrl ?? ''),
		queryFn: ({ signal }) =>
			apiRequest<ParsedPaste>('/teams/parse', { method: 'POST', body: { pasteUrl }, signal }),
		enabled: Boolean(pasteUrl),
		staleTime: Infinity,
		retry: false,
	});
