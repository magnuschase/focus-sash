import type { ParsedPaste, ParsePaste } from '@focus-sash/contracts';
import { useMutation } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { notifyError } from '../api/notifyError';

/** Reads a pokepast.es link or export text without saving a team, e.g. an opponent's sheet. */
export const useParsePaste = () =>
	useMutation({
		mutationFn: (input: ParsePaste) =>
			apiRequest<ParsedPaste>('/teams/parse', { method: 'POST', body: input }),
		onError: notifyError,
	});
