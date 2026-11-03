/**
 * Business rule 2 for an edit: the match's own games come first and in their order (one may be
 * left out to delete it), new games after them, so the games stay numbered in the order played.
 * Returns why the edit's games do not fit, or null.
 */
export const findGameOrderProblem = (
	existingIds: string[],
	editedIds: Array<string | undefined>
): string | null => {
	const firstNew = editedIds.indexOf(undefined);
	const kept = firstNew === -1 ? editedIds : editedIds.slice(0, firstNew);
	if (editedIds.slice(kept.length).some((id) => id !== undefined)) {
		return 'New games go after the games already noted';
	}
	if (kept.some((id) => !existingIds.includes(id ?? ''))) {
		return 'A game is not one of this match';
	}
	const positions = kept.map((id) => existingIds.indexOf(id ?? ''));
	if (positions.some((position, index) => index > 0 && position <= (positions[index - 1] ?? -1))) {
		return 'Games keep their order';
	}
	return null;
};
