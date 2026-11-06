'use client';

import { MAX_MATCHES_PER_ACTION } from '@focus-sash/contracts';
import { useDeleteMatches, useKeepMatches, useMoveMatches, useTeams } from '@focus-sash/hooks';
import { Button, SelectFormField, Spinner, toast } from '@focus-sash/ui';
import { useState } from 'react';

const TEAMS = { page: 1, pageSize: 50 } as const;

const matchCount = (count: number) => `${count} match${count === 1 ? '' : 'es'}`;

/**
 * Moves the selected matches to another team of their format, keeps them in their team, or deletes
 * them (on a second click), e.g. the games of a wrong import.
 */
export const MatchSelectionBar = ({
	formatId,
	excludeTeamId,
	matchIds,
	label,
	keepable = false,
	onDone,
}: {
	/** The selected matches' format; null when they are of several. */
	formatId: string | null | undefined;
	/** The team they are in, which is no target. */
	excludeTeamId?: string;
	matchIds: string[];
	/** e.g. "4 games selected (2 matches)". */
	label: string;
	/** Offers to keep matches outside their team in it. */
	keepable?: boolean;
	onDone: () => void;
}) => {
	const { data: teams } = useTeams(TEAMS);
	const moveMatches = useMoveMatches();
	const deleteMatches = useDeleteMatches();
	const keepMatches = useKeepMatches();
	const [targetTeamId, setTargetTeamId] = useState<string | undefined>();
	const [confirmDelete, setConfirmDelete] = useState(false);
	const busy = moveMatches.isPending || deleteMatches.isPending || keepMatches.isPending;
	const tooMany = matchIds.length > MAX_MATCHES_PER_ACTION;
	const targets = (teams?.items ?? [])
		.filter((candidate) => candidate.id !== excludeTeamId && candidate.formatId === formatId)
		.map((candidate) => ({ value: candidate.id, label: candidate.name }));

	const placeholder = (() => {
		if (formatId === null) {
			return 'Pick matches of one format';
		}
		return targets.length ? 'Pick a team' : 'No other team in this format';
	})();

	const move = async () => {
		if (!targetTeamId) {
			return;
		}
		try {
			const { moved } = await moveMatches.mutateAsync({ matchIds, teamId: targetTeamId });
			toast.success(`Moved ${matchCount(moved)}`);
			onDone();
		} catch {
			// The mutation's hook shows the error.
		}
	};
	const keep = async () => {
		try {
			const { kept } = await keepMatches.mutateAsync({ matchIds });
			toast.success(`Kept ${matchCount(kept)} in their team`);
			onDone();
		} catch {
			// The mutation's hook shows the error.
		}
	};
	const remove = async () => {
		if (!confirmDelete) {
			setConfirmDelete(true);
			return;
		}
		try {
			const { deleted } = await deleteMatches.mutateAsync({ matchIds });
			toast.success(`Deleted ${matchCount(deleted)}`);
			setConfirmDelete(false);
			onDone();
		} catch {
			// The mutation's hook shows the error.
		}
	};

	return (
		<div
			role='region'
			aria-label='Selected matches'
			className='flex flex-wrap items-end gap-3 rounded-xl border border-accent/40 bg-accent-muted/40 p-3'
		>
			<span className='flex flex-1 flex-col gap-0.5 text-sm'>
				<span>{label}</span>
				{tooMany && (
					<span className='text-xs text-danger'>{`At most ${MAX_MATCHES_PER_ACTION} matches at a time.`}</span>
				)}
			</span>
			<span className='w-56'>
				<SelectFormField
					name='moveTo'
					label='Move to'
					placeholder={placeholder}
					options={targets}
					value={targetTeamId}
					onChange={setTargetTeamId}
					disabled={!targets.length}
					error={null}
					size='sm'
				/>
			</span>
			<Button
				size='sm'
				variant='secondary'
				disabled={busy || tooMany || !targetTeamId}
				onClick={() => {
					move().catch(() => undefined);
				}}
			>
				{moveMatches.isPending && <Spinner />}
				Move
			</Button>
			{keepable && (
				<Button
					size='sm'
					variant='secondary'
					disabled={busy || tooMany}
					title='They count for the team they are in, e.g. games of an earlier version of it'
					onClick={() => {
						keep().catch(() => undefined);
					}}
				>
					{keepMatches.isPending && <Spinner />}
					Keep in their team
				</Button>
			)}
			<Button
				size='sm'
				variant='danger'
				disabled={busy || tooMany}
				onClick={() => {
					remove().catch(() => undefined);
				}}
			>
				{deleteMatches.isPending && <Spinner />}
				{confirmDelete ? `Delete ${matchCount(matchIds.length)}?` : 'Delete'}
			</Button>
			<Button size='sm' variant='ghost' disabled={busy} onClick={onDone}>
				Clear
			</Button>
		</div>
	);
};
