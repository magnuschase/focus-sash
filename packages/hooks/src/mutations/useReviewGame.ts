import type { GameReview, ReviewGame } from '@focus-sash/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { notifyError } from '../api/notifyError';
import { gameKeys } from '../queries/queryKeys';

/** Marks a game as reviewed, or takes the mark off. */
export const useReviewGame = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ gameId, ...input }: ReviewGame & { gameId: string }) =>
			apiRequest<GameReview>(`/games/${encodeURIComponent(gameId)}/review`, {
				method: 'POST',
				body: input,
			}),
		onSuccess: () => queryClient.invalidateQueries({ queryKey: gameKeys.all }),
		onError: notifyError,
	});
};
