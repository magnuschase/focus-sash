'use client';

import { ApiRequestError, useTeam } from '@focus-sash/hooks';
import { Card, CardDescription, CardTitle, Spinner } from '@focus-sash/ui';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { TeamHeader } from './TeamHeader';
import { TeamTabs } from './TeamTabs';

/** A team's workspace: its header and tabs above the open section. */
export const TeamWorkspace = ({ teamId, children }: { teamId: string; children: ReactNode }) => {
	const { data: team, error, isPending } = useTeam(teamId);

	if (isPending) {
		return <Spinner className='mx-auto size-6' />;
	}
	if (!team) {
		const notFound = error instanceof ApiRequestError && [400, 404].includes(error.status);
		return (
			<Card>
				<CardTitle>{notFound ? 'Team not found' : 'Could not load the team'}</CardTitle>
				<CardDescription className='mt-2'>
					<Link href='/teams' className='text-link'>
						&gt; back to your teams
					</Link>
				</CardDescription>
			</Card>
		);
	}

	return (
		<div className='flex flex-col gap-6'>
			<TeamHeader team={team} />
			<TeamTabs teamId={team.id} />
			{children}
		</div>
	);
};
