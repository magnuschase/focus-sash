'use client';

import { useActiveTeam, useTeamAction, useTeams } from '@focus-sash/hooks';
import {
	MonoLabel,
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
	Spinner,
	TeamStrip,
	cn,
} from '@focus-sash/ui';
import { ArrowLeftRight } from 'lucide-react';
import Link from 'next/link';

const SWITCHABLE_TEAMS = { page: 1, pageSize: 50 } as const;

/**
 * Header pill: the active team's sprites, a select to switch teams and a link to manage them.
 * On narrow screens it wraps, uses smaller sprites and drops the label.
 */
export const ActiveTeamSwitcher = ({ className }: { className?: string }) => {
	const { data: activeTeam, isPending } = useActiveTeam();
	const { data: teams } = useTeams(SWITCHABLE_TEAMS);
	const teamAction = useTeamAction();

	return (
		<div
			className={cn(
				'flex max-w-full flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-2xl border border-border/70 bg-surface px-3 py-1.5 md:flex-nowrap md:pr-2 md:pl-5',
				className
			)}
		>
			<MonoLabel className='hidden items-center gap-2 lg:flex'>
				<span aria-hidden className='size-1.5 rounded-full bg-accent-soft' />
				Selected team:
			</MonoLabel>

			{isPending && <Spinner />}
			{!isPending && !activeTeam && (
				<Link href='/teams' className='text-sm text-link hover:underline'>
					import a team
				</Link>
			)}
			{activeTeam && (
				<>
					<TeamStrip
						size={36}
						className='[&_img]:size-7 md:[&_img]:size-9'
						members={activeTeam.members.map((member) => ({
							spriteId: member.species.spriteId,
							name: member.species.name,
						}))}
					/>
					<Select
						value={activeTeam.id}
						disabled={teamAction.isPending}
						onValueChange={(teamId) => teamAction.mutate({ teamId, action: 'activate' })}
					>
						<SelectTrigger
							size='sm'
							aria-label='Switch active team'
							className='max-w-36 border-transparent bg-transparent md:max-w-48'
						>
							<SelectValue />
						</SelectTrigger>
						<SelectContent align='end'>
							{(teams?.items ?? [activeTeam]).map((team) => (
								<SelectItem key={team.id} value={team.id}>
									{team.name}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</>
			)}

			<Link
				href='/teams'
				aria-label='Manage teams'
				className='flex size-8 items-center justify-center rounded-lg text-subtle transition-colors hover:bg-surface-raised hover:text-foreground'
			>
				<ArrowLeftRight aria-hidden className='size-4' />
			</Link>
		</div>
	);
};
