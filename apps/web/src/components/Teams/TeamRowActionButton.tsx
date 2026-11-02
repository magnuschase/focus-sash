'use client';

import type { Team } from '@focus-sash/contracts';
import { useTeamAction } from '@focus-sash/hooks';
import { Button, Spinner, toast } from '@focus-sash/ui';
import { ArchiveRestore, Star, type LucideIcon } from 'lucide-react';

type RowAction = 'activate' | 'restore';

const ROW_ACTIONS: Record<RowAction, { label: string; icon: LucideIcon; done: string }> = {
	activate: { label: 'Set active', icon: Star, done: 'is now your active team' },
	restore: { label: 'Restore', icon: ArchiveRestore, done: 'restored' },
};

export interface ITeamRowActionButtonProps {
	team: Pick<Team, 'id' | 'name'>;
	action: RowAction;
}

/** A team action straight from the teams table (its own mutation, so only this row waits). */
export const TeamRowActionButton = ({ team, action }: ITeamRowActionButtonProps) => {
	const teamAction = useTeamAction();
	const { label, icon: Icon, done } = ROW_ACTIONS[action];

	return (
		<Button
			size='sm'
			variant={action === 'activate' ? 'ghost' : 'secondary'}
			disabled={teamAction.isPending}
			onClick={() =>
				teamAction.mutate(
					{ teamId: team.id, action },
					{ onSuccess: () => toast.success(`${team.name} ${done}`) }
				)
			}
		>
			{teamAction.isPending ? <Spinner /> : <Icon aria-hidden />}
			{label}
		</Button>
	);
};
