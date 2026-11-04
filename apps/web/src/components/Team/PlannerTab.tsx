import { MatchupPlanner } from '../Planner/MatchupPlanner';
import { ArchetypeMatrix } from './ArchetypeMatrix';

/** The matchup planner of the team, and how its format's teams did against each archetype. */
export const PlannerTab = ({ teamId }: { teamId: string }) => (
	<div className='flex flex-col gap-6'>
		<MatchupPlanner teamId={teamId} />
		<ArchetypeMatrix teamId={teamId} />
	</div>
);
