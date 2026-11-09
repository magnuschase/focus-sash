'use client';

import type { Tournament } from '@focus-sash/contracts';
import { Button, StatusPill, Switch } from '@focus-sash/ui';
import { createColumnHelper, type ColumnDef } from '@tanstack/react-table';
import { ExternalLink, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { useMemo } from 'react';
import { formatPlayedAt } from '@/lib/formatPlayedAt';
import { TOURNAMENT_SOURCE_LABEL } from '@/lib/tournamentSourceLabel';

const columnHelper = createColumnHelper<Tournament>();

export interface ITournamentActions {
	/** The tournament an action runs for, if any. */
	pendingId: string | null;
	onSync: (tournament: Tournament) => void;
	onFollow: (tournament: Tournament, follow: boolean) => void;
}

const describeRun = ({ entry, players }: Tournament) => {
	const { wins, losses, ties } = entry.record;
	const place = (() => {
		if (entry.droppedRound !== null) {
			return `dropped in round ${entry.droppedRound}`;
		}
		return entry.placing !== null ? `#${entry.placing} of ${players}` : `${players} players`;
	})();
	return { record: `${wins}–${losses}${ties ? `–${ties}` : ''}`, place };
};

/** Columns of the user's tournaments: the event, the team, how it went, rounds and live sync. */
export const useTournamentColumns = ({ pendingId, onSync, onFollow }: ITournamentActions) =>
	useMemo(
		() =>
			[
				columnHelper.display({
					id: 'tournament',
					header: 'Tournament',
					cell: ({ row: { original } }) => (
						<span className='flex min-w-0 flex-col gap-0.5'>
							<span className='font-heading'>{original.name}</span>
							<span className='flex items-center gap-2 text-xs text-muted'>
								{formatPlayedAt(original.startsAt)}
								<a
									href={original.url}
									target='_blank'
									rel='noreferrer'
									className='inline-flex items-center gap-1 text-link hover:underline'
								>
									<ExternalLink aria-hidden className='size-3' />
									{TOURNAMENT_SOURCE_LABEL[original.source]}
								</a>
							</span>
						</span>
					),
				}),
				columnHelper.display({
					id: 'team',
					header: 'Team',
					cell: ({ row: { original } }) => (
						<Link
							href={`/teams/${original.entry.team.id}/matches`}
							className='text-sm hover:underline'
						>
							{original.entry.team.name}
						</Link>
					),
				}),
				columnHelper.display({
					id: 'run',
					header: 'Run',
					cell: ({ row: { original } }) => {
						const { record, place } = describeRun(original);
						return (
							<span className='flex flex-col gap-0.5'>
								<span className='font-mono'>{record}</span>
								<span className='text-xs text-muted'>{`${original.entry.playerName} · ${place}`}</span>
							</span>
						);
					},
				}),
				columnHelper.display({
					id: 'rounds',
					header: 'Rounds',
					cell: ({ row: { original } }) => <span className='font-mono'>{original.matches}</span>,
				}),
				columnHelper.display({
					id: 'live',
					header: 'Live sync',
					cell: ({ row: { original } }) =>
						original.finished ? (
							<StatusPill tone='muted'>finished</StatusPill>
						) : (
							<span className='flex items-center gap-2'>
								<Switch
									aria-label={`Follow ${original.name}`}
									checked={original.entry.followed}
									disabled={pendingId === original.id}
									onCheckedChange={(follow) => onFollow(original, follow)}
								/>
								{original.entry.followed && <StatusPill tone='accent'>live</StatusPill>}
							</span>
						),
				}),
				columnHelper.display({
					id: 'actions',
					header: () => <span className='sr-only'>Actions</span>,
					cell: ({ row: { original } }) => (
						<span className='flex flex-col items-end gap-1'>
							<Button
								type='button'
								size='sm'
								variant='ghost'
								disabled={pendingId === original.id}
								onClick={() => onSync(original)}
							>
								<RefreshCw aria-hidden />
								Sync now
							</Button>
							{original.entry.syncedAt && (
								<span className='text-xs text-subtle'>
									{`synced ${formatPlayedAt(original.entry.syncedAt)}`}
								</span>
							)}
						</span>
					),
				}),
			] as ColumnDef<Tournament, unknown>[],
		[pendingId, onSync, onFollow]
	);
