import { MAX_PAGE_SIZE } from '@focus-sash/contracts';
import { usePlannedOpponents, useTeam } from '@focus-sash/hooks';
import { memo } from 'react';
import { DamageCalculator } from '@/components/Calc/DamageCalculator';
import { MatchNotebookPage } from '@/components/Notebook/MatchNotebookPage';
import { ArchetypeStats } from '@/components/Team/ArchetypeStats';
import { GamesTab } from '@/components/Team/GamesTab';
import { MatchesTab } from '@/components/Team/MatchesTab';
import { MatchupsTab } from '@/components/Team/MatchupsTab';
import { PlannerTab } from '@/components/Team/PlannerTab';
import { TeamMembersTab } from '@/components/Team/TeamMembersTab';
import { TeamWorkspace } from '@/components/Team/TeamWorkspace';
import { UsageTab } from '@/components/Team/UsageTab';
import { TournamentsTable } from '@/components/Tournaments/TournamentsTable';
import { toCalcMember } from '@/lib/calc/toCalcMember';
import { useDemo } from '../app/useDemo';

// The web app's pages, put together as its routes do.

export const MembersPage = memo(() => {
	const { teamId } = useDemo();
	return (
		<TeamWorkspace teamId={teamId}>
			<TeamMembersTab teamId={teamId} />
		</TeamWorkspace>
	);
});

export const GamesPage = memo(() => {
	const { teamId } = useDemo();
	return (
		<TeamWorkspace teamId={teamId}>
			<GamesTab teamId={teamId} />
		</TeamWorkspace>
	);
});

export const MatchesPage = memo(() => {
	const { teamId } = useDemo();
	return (
		<TeamWorkspace teamId={teamId}>
			<MatchesTab teamId={teamId} />
		</TeamWorkspace>
	);
});

export const UsagePage = memo(() => {
	const { teamId } = useDemo();
	return (
		<TeamWorkspace teamId={teamId}>
			<UsageTab teamId={teamId} />
		</TeamWorkspace>
	);
});

export const MatchupsPage = memo(() => {
	const { teamId } = useDemo();
	return (
		<TeamWorkspace teamId={teamId}>
			<MatchupsTab teamId={teamId} />
		</TeamWorkspace>
	);
});

export const ArchetypesPage = memo(() => {
	const { teamId } = useDemo();
	return <ArchetypeStats teamId={teamId} />;
});

export const PlannerPage = memo(() => {
	const { teamId } = useDemo();
	return (
		<TeamWorkspace teamId={teamId}>
			<PlannerTab teamId={teamId} />
		</TeamWorkspace>
	);
});

export const NotebookPage = memo(() => {
	const { teamId, matchId } = useDemo();
	return <MatchNotebookPage teamId={teamId} matchId={matchId} />;
});

export const TournamentsPage = memo(() => <TournamentsTable />);

/** The team against the first team of its planner. */
export const CalculatorPage = memo(() => {
	const { teamId } = useDemo();
	const { data: team } = useTeam(teamId);
	const { data: planned } = usePlannedOpponents({ teamId, page: 1, pageSize: MAX_PAGE_SIZE });
	const opponent = planned?.items[0];
	return (
		team &&
		opponent && (
			<DamageCalculator
				match={{
					team,
					opponentMembers: opponent.opponentTeam.map(toCalcMember),
					firstLeftId: undefined,
					firstRight: 0,
				}}
			/>
		)
	);
});
