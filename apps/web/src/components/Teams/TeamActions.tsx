'use client';

import type { Team } from '@focus-sash/contracts';
import { ApiRequestError, useDeleteTeam, useTeamAction } from '@focus-sash/hooks';
import { Button, toast } from '@focus-sash/ui';
import { Archive, ArchiveRestore, Star, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

/** Delete asks again instead of a browser dialog, and a third time for a team with matches. */
const DELETE_STEP = { Idle: 'idle', Confirm: 'confirm', WithMatches: 'withMatches' } as const;
type DeleteStep = (typeof DELETE_STEP)[keyof typeof DELETE_STEP];

const DELETE_LABEL: Record<DeleteStep, string> = {
	idle: 'Delete',
	confirm: 'Click again to delete',
	withMatches: 'Are you absolutely sure you want to delete this team?',
};

/**
 * A team's actions: make it active, archive or restore it, and delete it. A team with matches is
 * deleted with them only once the user is told how many and clicks again.
 */
export const TeamActions = ({ team }: { team: Team }) => {
	const router = useRouter();
	const teamAction = useTeamAction();
	const deleteTeam = useDeleteTeam();
	const [step, setStep] = useState<DeleteStep>(DELETE_STEP.Idle);
	/** Why the team was not deleted: the matches it has. */
	const [hasMatches, setHasMatches] = useState<string | null>(null);
	const isBusy = teamAction.isPending || deleteTeam.isPending;

	const handleDelete = async () => {
		if (step === DELETE_STEP.Idle) {
			setStep(DELETE_STEP.Confirm);
			return;
		}
		try {
			await deleteTeam.mutateAsync({
				teamId: team.id,
				withMatches: step === DELETE_STEP.WithMatches,
			});
			toast.success(`Deleted ${team.name}`);
			router.push('/teams');
		} catch (error) {
			if (error instanceof ApiRequestError && error.code === 'TEAM_HAS_MATCHES') {
				setStep(DELETE_STEP.WithMatches);
				setHasMatches(error.message);
			}
		}
	};

	return (
		<div className='flex flex-wrap gap-2'>
			{!team.isActive && !team.archivedAt && (
				<Button
					size='sm'
					variant='primary'
					disabled={isBusy}
					onClick={() => teamAction.mutate({ teamId: team.id, action: 'activate' })}
				>
					<Star aria-hidden />
					Set as active
				</Button>
			)}
			{team.archivedAt ? (
				<Button
					size='sm'
					disabled={isBusy}
					onClick={() => teamAction.mutate({ teamId: team.id, action: 'restore' })}
				>
					<ArchiveRestore aria-hidden />
					Restore
				</Button>
			) : (
				<Button
					size='sm'
					variant='ghost'
					disabled={isBusy}
					onClick={() => teamAction.mutate({ teamId: team.id, action: 'archive' })}
				>
					<Archive aria-hidden />
					Archive
				</Button>
			)}
			<Button
				size='sm'
				variant='danger'
				disabled={isBusy}
				onClick={() => {
					handleDelete().catch(() => undefined);
				}}
				onBlur={() => {
					setStep(DELETE_STEP.Idle);
					setHasMatches(null);
				}}
			>
				<Trash2 aria-hidden />
				{DELETE_LABEL[step]}
			</Button>
			{hasMatches && (
				<p role='alert' className='basis-full text-sm text-muted'>
					{hasMatches}
				</p>
			)}
		</div>
	);
};
