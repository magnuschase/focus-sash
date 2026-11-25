import type { PokepasteUpload, UploadPokepaste } from '@focus-sash/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { notifyError } from '../api/notifyError';
import { teamFileKeys, teamKeys, vsRecorderKeys } from '../queries/queryKeys';

export interface IUploadPokepasteInput {
	teamId: string;
	upload: UploadPokepaste;
}

/** Uploads a team to pokepast.es; a closed team sheet becomes the team's link. */
export const useUploadPokepaste = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ teamId, upload }: IUploadPokepasteInput) =>
			apiRequest<PokepasteUpload>(`/teams/${encodeURIComponent(teamId)}/pokepaste`, {
				method: 'POST',
				body: upload,
			}),
		onSuccess: () =>
			Promise.all([
				queryClient.invalidateQueries({ queryKey: teamKeys.all }),
				// Both exports carry the team's link.
				queryClient.invalidateQueries({ queryKey: teamFileKeys.all }),
				queryClient.invalidateQueries({ queryKey: vsRecorderKeys.all }),
			]),
		onError: notifyError,
	});
};
