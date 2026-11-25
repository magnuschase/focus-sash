import type { ParsedPaste, ParsePaste } from '@focus-sash/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { notifyError } from '../api/notifyError';
import { pasteKeys } from '../queries/queryKeys';

/** Reads a pokepast.es link or export text without saving a team, e.g. an opponent's sheet. */
export const useParsePaste = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (input: ParsePaste) =>
			apiRequest<ParsedPaste>('/teams/parse', { method: 'POST', body: input }),
		onSuccess: (paste, { pasteUrl }) => {
			// A paste never changes: what was read of a link answers usePokepaste too.
			if (pasteUrl) {
				queryClient.setQueryData(pasteKeys.detail(pasteUrl), paste);
			}
		},
		onError: notifyError,
	});
};
