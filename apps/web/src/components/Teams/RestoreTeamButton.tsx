'use client';

import type { Team } from '@focus-sash/contracts';
import { useTeamAction } from '@focus-sash/hooks';
import { Button, Spinner, toast } from '@focus-sash/ui';
import { ArchiveRestore } from 'lucide-react';

/** Restores an archived team straight from the teams table (its own mutation, so only this row waits). */
export const RestoreTeamButton = ({ team }: { team: Pick<Team, 'id' | 'name'> }) => {
	const teamAction = useTeamAction();

	return (
		<Button
			size='sm'
			disabled={teamAction.isPending}
			onClick={() =>
				teamAction.mutate(
					{ teamId: team.id, action: 'restore' },
					{ onSuccess: () => toast.success(`Restored ${team.name}`) }
				)
			}
		>
			{teamAction.isPending ? <Spinner /> : <ArchiveRestore aria-hidden />}
			Restore
		</Button>
	);
};
