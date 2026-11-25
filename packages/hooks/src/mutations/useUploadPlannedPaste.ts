import type { PokepasteUpload, UploadPlannedPaste } from '@focus-sash/contracts';
import { useMutation } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { notifyError } from '../api/notifyError';

/** Uploads an opposing team to pokepast.es as the planner's editor holds it; saves nothing. */
export const useUploadPlannedPaste = () =>
	useMutation({
		mutationFn: (upload: UploadPlannedPaste) =>
			apiRequest<PokepasteUpload>('/planned-opponents/pokepaste', {
				method: 'POST',
				body: upload,
			}),
		onError: notifyError,
	});
