import {
	NOT_FINISHED,
	type MatchNotebookFormValues,
} from '@/lib/schemas/matches/matchNotebookForm.schema';

/** A game of the notebook before anything is noted: no result or picks yet. */
export const newNotebookGame = (): MatchNotebookFormValues['games'][number] => ({
	result: NOT_FINISHED,
	notes: '',
	picks: [],
	opponentPicks: [],
});
