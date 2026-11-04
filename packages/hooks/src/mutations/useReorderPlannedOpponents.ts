import type { PlannedOpponentPage, ReorderPlannedOpponents } from '@focus-sash/contracts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../api/apiRequest';
import { notifyError } from '../api/notifyError';
import { plannerKeys } from '../queries/queryKeys';

/**
 * Puts a team's planner in a new order. The lists show it at once and go back to the stored order
 * if saving fails.
 */
export const useReorderPlannedOpponents = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (input: ReorderPlannedOpponents) =>
			apiRequest<void>('/planned-opponents/reorder', { method: 'POST', body: input }),
		onMutate: async ({ teamId, ids }) => {
			await queryClient.cancelQueries({ queryKey: plannerKeys.lists() });
			const lists = queryClient.getQueriesData<PlannedOpponentPage>({
				queryKey: plannerKeys.lists(),
			});
			const order = new Map(ids.map((id, position) => [id, position]));
			lists.forEach(([queryKey, page]) => {
				if (page?.items.every((item) => item.teamId === teamId)) {
					queryClient.setQueryData<PlannedOpponentPage>(queryKey, {
						...page,
						items: [...page.items].sort(
							(a, b) => (order.get(a.id) ?? a.position) - (order.get(b.id) ?? b.position)
						),
					});
				}
			});
			return { lists };
		},
		onError: (error, _, context) => {
			context?.lists.forEach(([queryKey, page]) => queryClient.setQueryData(queryKey, page));
			notifyError(error);
		},
		onSettled: () => queryClient.invalidateQueries({ queryKey: plannerKeys.lists() }),
	});
};
