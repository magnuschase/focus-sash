'use client';

import { ApiRequestError, useTeam } from '@focus-sash/hooks';
import { Button, Card, CardDescription, CardHeader, CardTitle, Spinner } from '@focus-sash/ui';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import Link from 'next/link';
import { TeamActions } from './TeamActions';
import { TeamMemberCard } from './TeamMemberCard';
import { TeamSettingsForm } from './TeamSettingsForm';
import { TeamStatus } from './TeamStatus';

export const TeamDetail = ({ teamId }: { teamId: string }) => {
	const { data: team, error, isPending } = useTeam(teamId);

	if (isPending) {
		return <Spinner className='mx-auto mt-24 size-6' />;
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
		<div className='flex flex-col gap-8'>
			<Card>
				<CardHeader className='justify-between'>
					<span className='flex flex-wrap items-center gap-3'>
						<Button asChild size='icon' variant='ghost' aria-label='Back to teams'>
							<Link href='/teams'>
								<ArrowLeft />
							</Link>
						</Button>
						<CardTitle>{team.name}</CardTitle>
						<TeamStatus team={team} />
					</span>
					<TeamActions team={team} />
				</CardHeader>
				<TeamSettingsForm team={team} />
				{team.pasteUrl && (
					<a
						href={team.pasteUrl}
						target='_blank'
						rel='noreferrer'
						className='mt-5 inline-flex items-center gap-1.5 text-sm text-link hover:underline'
					>
						<ExternalLink aria-hidden className='size-4' />
						{team.pasteUrl}
					</a>
				)}
			</Card>
			<section className='grid gap-4 sm:grid-cols-2 xl:grid-cols-3' aria-label='Team members'>
				{team.members.map((member) => (
					<TeamMemberCard key={member.slot} member={member} />
				))}
			</section>
		</div>
	);
};
