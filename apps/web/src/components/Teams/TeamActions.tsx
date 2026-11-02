'use client';

import type { Team } from '@focus-sash/contracts';
import { useDeleteTeam, useTeamAction } from '@focus-sash/hooks';
import { Button, toast } from '@focus-sash/ui';
import { Archive, ArchiveRestore, Star, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export const TeamActions = ({ team }: { team: Team }) => {
	const router = useRouter();
	const teamAction = useTeamAction();
	const deleteTeam = useDeleteTeam();
	// Deleting asks for a second click instead of a browser confirm dialog.
	const [confirmDelete, setConfirmDelete] = useState(false);
	const isBusy = teamAction.isPending || deleteTeam.isPending;

	const handleDelete = async () => {
		if (!confirmDelete) {
			setConfirmDelete(true);
			return;
		}
		await deleteTeam.mutateAsync(team.id);
		toast.success(`Deleted ${team.name}`);
		router.push('/teams');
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
				onClick={handleDelete}
				onBlur={() => setConfirmDelete(false)}
			>
				<Trash2 aria-hidden />
				{confirmDelete ? 'Click again to delete' : 'Delete'}
			</Button>
		</div>
	);
};
