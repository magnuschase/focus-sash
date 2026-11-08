'use client';

import type { PlannedOpponent } from '@focus-sash/contracts';
import { useUpdatePlannedOpponent } from '@focus-sash/hooks';
import { toast } from '@focus-sash/ui';
import { useState } from 'react';
import { appendNoteLine } from '@/lib/appendNoteLine';
import { toCalcMember } from '@/lib/calc/toCalcMember';
import { toPlannedOpponentValues } from '@/lib/toPlannedOpponentValues';
import { toSavePlannedOpponent } from '@/lib/toSavePlannedOpponent';
import { CalcDialog } from '../Calc/CalcDialog';

/** Runs calcs against a team of the planner, and adds results to its saved notes straight away. */
export const PlannedCalcButton = ({ planned }: { planned: PlannedOpponent }) => {
	const updatePlanned = useUpdatePlannedOpponent();
	// Results can follow each other before the planner reloads: each builds on the last one saved.
	const [saved, setSaved] = useState(planned);
	const latest = saved.version > planned.version ? saved : planned;

	const addToNotes = async (summary: string) => {
		const updated = await updatePlanned.mutateAsync({
			plannedOpponentId: latest.id,
			edit: {
				...toSavePlannedOpponent(toPlannedOpponentValues(latest)),
				notes: appendNoteLine(latest.notes, summary),
				version: latest.version,
			},
		});
		setSaved(updated);
		toast.success('Added to the notes on this team');
	};

	return (
		<CalcDialog
			teamId={planned.teamId}
			buttonLabel={`Damage calc against ${planned.name}`}
			title={`calc against ${planned.name}`}
			description='Your team against this opposing team. Results you add go straight to its notes.'
			saveLabel='Add to team notes'
			getStart={() => ({
				opponentMembers: latest.opponentTeam.map(toCalcMember),
				firstRight: 0,
			})}
			// The mutation's hook shows the error.
			onSaveResult={(summary) => addToNotes(summary).catch(() => undefined)}
		/>
	);
};
