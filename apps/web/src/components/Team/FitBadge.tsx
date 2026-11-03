'use client';

import { TEAM_FIT, type TeamFit } from '@focus-sash/contracts';
import { useTeams } from '@focus-sash/hooks';

const TEAMS = { page: 1, pageSize: 50, includeArchived: true } as const;

/** Warns when a match's six from team preview is not this team's: another team's, or no team's. */
export const FitBadge = ({ fit, fitTeamId }: { fit: TeamFit | null; fitTeamId: string | null }) => {
	const { data: teams } = useTeams(TEAMS);
	if (fit === TEAM_FIT.None) {
		return (
			<span className='rounded bg-danger/10 px-1.5 py-0.5 font-mono text-[0.65rem] tracking-wider text-danger uppercase'>
				fits none of your teams
			</span>
		);
	}
	if (fit === TEAM_FIT.OtherTeam) {
		const name = teams?.items.find((team) => team.id === fitTeamId)?.name ?? 'another team';
		return (
			<span className='rounded bg-accent-muted px-1.5 py-0.5 font-mono text-[0.65rem] tracking-wider text-accent-soft uppercase'>
				{`six of ${name}`}
			</span>
		);
	}
	return null;
};
