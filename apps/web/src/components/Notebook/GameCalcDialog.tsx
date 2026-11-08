'use client';

import { toast } from '@focus-sash/ui';
import { useFormContext } from 'react-hook-form';
import { appendNoteLine } from '@/lib/appendNoteLine';
import { toCalcMember } from '@/lib/calc/toCalcMember';
import type { MatchNotebookFormValues } from '@/lib/schemas/matches/matchNotebookForm.schema';
import { CalcDialog } from '../Calc/CalcDialog';

/** Runs calcs for a game over the note, starting from its leads, and adds results to its notes. */
export const GameCalcDialog = ({ index, teamId }: { index: number; teamId: string }) => {
	const { getValues, setValue } = useFormContext<MatchNotebookFormValues>();
	const gameNumber = index + 1;

	return (
		<CalcDialog
			teamId={teamId}
			buttonLabel={`Damage calc for game ${gameNumber}`}
			buttonClassName='self-start lg:mt-auto'
			title={`calc for game ${gameNumber}`}
			description='Your team against the six noted. Save a result to add it to the notes of this game.'
			saveLabel='Save to game notes'
			getStart={() => {
				const slots = getValues('opponentTeam').flatMap((slot) =>
					slot.mon ? [{ ...slot, mon: slot.mon }] : []
				);
				const game = getValues(`games.${index}`);
				return {
					opponentMembers: slots.map(toCalcMember),
					firstLeftId: game.self.slots[0],
					firstRight: Math.max(
						0,
						slots.findIndex((slot) => slot.mon.speciesId === game.opponent.slots[0])
					),
				};
			}}
			onSaveResult={(summary) => {
				const name = `games.${index}.notes` as const;
				setValue(name, appendNoteLine(getValues(name), summary), { shouldDirty: true });
				toast.success(`Added to the notes of game ${gameNumber}`);
			}}
		/>
	);
};
