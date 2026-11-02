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

/** Header pill: the active team's sprites, a select to switch teams and a link to manage them. */
export const ActiveTeamSwitcher = ({ className }: { className?: string }) => {
	const { data: activeTeam, isPending } = useActiveTeam();
	const { data: teams } = useTeams(SWITCHABLE_TEAMS);
	const teamAction = useTeamAction();

	return (
		<div
			className={cn(
				'hidden items-center gap-3 rounded-2xl border border-border/70 bg-surface py-1.5 pr-2 pl-5 md:flex',
				className
			)}
		>
			<MonoLabel className='flex items-center gap-2'>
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
							className='max-w-48 border-transparent bg-transparent'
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
