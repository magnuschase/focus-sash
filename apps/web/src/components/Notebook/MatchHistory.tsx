'use client';

import { REVISION_SOURCE, type MatchRevision } from '@focus-sash/contracts';
import { useMatchRevisions, useRestoreRevision } from '@focus-sash/hooks';
import { Button, MonoLabel, Spinner, toast } from '@focus-sash/ui';
import { History } from 'lucide-react';
import { useState } from 'react';
import { formatPlayedAt } from '@/lib/formatPlayedAt';

/** How a version came about: noted, imported, edited or synced. */
const madeBy = ({ source, revision }: MatchRevision, first: boolean) => {
	if (source === REVISION_SOURCE.Import) {
		return first ? 'Imported from Showdown' : 'Updated by an import';
	}
	if (source === REVISION_SOURCE.Sync) {
		return 'Synced from the tournament';
	}
	return first && revision === 1 ? 'Noted by hand' : 'Edited';
};

/**
 * A match's history, newest first: each version with what it changed, and a way to bring an older
 * one back (a second click confirms). Bringing one back is itself a new version.
 */
export const MatchHistory = ({
	matchId,
	version,
	onRestored,
}: {
	matchId: string;
	/** The version the page shows. */
	version: number;
	/** The version that brought an older one back. */
	onRestored: (version: number) => void;
}) => {
	const { data: revisions, isPending } = useMatchRevisions(matchId);
	const restoreRevision = useRestoreRevision();
	const [confirming, setConfirming] = useState<number | null>(null);
	const oldest = revisions?.[revisions.length - 1]?.revision;

	const restore = async (revision: number) => {
		if (confirming !== revision) {
			setConfirming(revision);
			return;
		}
		setConfirming(null);
		try {
			const match = await restoreRevision.mutateAsync({ matchId, revision, version });
			toast.success(`Version ${revision} is back, as version ${match.version}`);
			onRestored(match.version);
		} catch {
			// The mutation's hook shows the error.
		}
	};

	return (
		<section
			aria-label='History'
			className='mt-10 flex flex-col gap-4 border-t border-border/70 pt-6'
		>
			<MonoLabel className='flex items-center gap-2'>
				<History aria-hidden className='size-4' />
				History
			</MonoLabel>
			{isPending && <Spinner />}
			<ol className='flex flex-col gap-2'>
				{revisions?.map((revision) => {
					const current = revision.revision === version;
					return (
						<li
							key={revision.revision}
							className='flex flex-wrap items-start justify-between gap-3 rounded-lg bg-surface-raised px-4 py-3'
						>
							<span className='flex min-w-0 flex-col gap-1'>
								<span className='flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm'>
									<span className='font-mono'>{`v${revision.revision}`}</span>
									<span>{madeBy(revision, revision.revision === oldest)}</span>
									<span className='text-xs text-muted'>{formatPlayedAt(revision.createdAt)}</span>
									{current && (
										<span className='rounded bg-accent-muted px-1.5 py-0.5 font-mono text-[0.65rem] tracking-wider text-accent-soft uppercase'>
											current
										</span>
									)}
								</span>
								{revision.changes.length > 0 && (
									<ul className='flex flex-col gap-0.5 text-xs text-muted'>
										{revision.changes.map((change) => (
											<li key={change}>{change}</li>
										))}
									</ul>
								)}
							</span>
							{!current && (
								<Button
									type='button'
									size='sm'
									variant={confirming === revision.revision ? 'danger' : 'ghost'}
									disabled={restoreRevision.isPending}
									onClick={() => {
										restore(revision.revision).catch(() => undefined);
									}}
								>
									{restoreRevision.isPending &&
										restoreRevision.variables?.revision === revision.revision && <Spinner />}
									{confirming === revision.revision ? 'Bring it back?' : 'Restore this version'}
								</Button>
							)}
						</li>
					);
				})}
			</ol>
		</section>
	);
};
