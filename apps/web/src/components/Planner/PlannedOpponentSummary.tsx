import type { PlannedOpponent } from '@focus-sash/contracts';
import { OpponentSets } from './OpponentSets';
import { PlanList } from './PlanList';
import { PlannedMatches } from './PlannedMatches';

/** Everything noted on an opposing team: its notes, sets, plans and the matches against it. */
export const PlannedOpponentSummary = ({ planned }: { planned: PlannedOpponent }) => (
	<>
		{planned.notes && (
			<p className='text-sm wrap-anywhere whitespace-pre-wrap text-muted'>{planned.notes}</p>
		)}
		<OpponentSets team={planned.opponentTeam} />
		<PlanList planned={planned} />
		<PlannedMatches teamId={planned.teamId} matches={planned.matches} />
	</>
);
