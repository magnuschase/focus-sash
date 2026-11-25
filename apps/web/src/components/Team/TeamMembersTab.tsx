'use client';

import { useTeam } from '@focus-sash/hooks';
import { Card, CardHeader, CardTitle } from '@focus-sash/ui';
import { TeamActions } from '../Teams/TeamActions';
import { TeamMemberCard } from '../Teams/TeamMemberCard';
import { TeamPasteSettings } from '../Teams/TeamPasteSettings';
import { TeamSettingsForm } from '../Teams/TeamSettingsForm';

/**
 * The six from the paste in detail (their sets can be changed), plus the team's settings, its
 * paste and its actions.
 */
export const TeamMembersTab = ({ teamId }: { teamId: string }) => {
	const { data: team } = useTeam(teamId);
	if (!team) {
		return null;
	}

	return (
		<div className='flex flex-col gap-6'>
			<section className='grid gap-4 sm:grid-cols-2 xl:grid-cols-3' aria-label='Team members'>
				{team.members.map((member) => (
					<TeamMemberCard key={member.slot} teamId={team.id} member={member} />
				))}
			</section>
			<Card>
				<CardHeader className='justify-between'>
					<CardTitle>settings</CardTitle>
					<TeamActions team={team} />
				</CardHeader>
				<TeamSettingsForm team={team} />
				<TeamPasteSettings team={team} />
			</Card>
		</div>
	);
};
