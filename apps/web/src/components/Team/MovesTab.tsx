'use client';

import { useTeamMoves } from '@focus-sash/hooks';
import { Card, CardDescription, CardHeader, CardTitle, Spinner, cn } from '@focus-sash/ui';
import Link from 'next/link';
import { formatReplayCount } from '@/lib/formatReplayCount';
import { LoadError } from '../AppShell/LoadError';
import { MonLabel } from './MonLabel';

/** Every move each team member used in the team's replays, as bars, marked when off the paste. */
export const MovesTab = ({ teamId }: { teamId: string }) => {
	const { data: moves, isError } = useTeamMoves({ teamId });

	if (!moves) {
		return isError ? <LoadError what='the move usage' /> : <Spinner className='mx-auto size-6' />;
	}

	return (
		<Card>
			<CardHeader className='flex-col items-start gap-1'>
				<CardTitle>move usage</CardTitle>
				<CardDescription>
					{`From ${formatReplayCount(moves.replayGames)}; notes written by hand do not record moves. Moves that are not in the paste are marked; open a move to see the games that used it.`}
				</CardDescription>
				<Link
					href={`/teams/${teamId}/games?offPaste=true`}
					className='text-sm text-link hover:underline'
				>
					Games with moves not in the paste →
				</Link>
			</CardHeader>
			<div className='grid gap-4 md:grid-cols-2 xl:grid-cols-3'>
				{moves.members.map((member) => (
					<section
						key={member.mon.speciesId}
						className='flex flex-col gap-3 rounded-xl border border-border/70 bg-background/60 p-4'
						aria-label={`${member.displayName} moves`}
					>
						<span className='flex items-center justify-between gap-2'>
							<MonLabel mon={{ ...member.mon, name: member.displayName }} size={40} />
							<span className='font-mono text-xs text-muted'>{`${member.uses} ${member.uses === 1 ? 'use' : 'uses'}`}</span>
						</span>
						{member.moves.length ? (
							<ul className='flex flex-col gap-2'>
								{member.moves.map((move) => (
									<li key={move.move} className='flex flex-col gap-1 text-sm'>
										<span className='flex items-center justify-between gap-2'>
											<span className='flex items-center gap-2'>
												<Link
													href={`/teams/${teamId}/games?move=${encodeURIComponent(move.move)}`}
													className='hover:text-link hover:underline'
												>
													{move.move}
												</Link>
												{!move.inPaste && (
													<span className='rounded bg-danger/10 px-1.5 py-0.5 font-mono text-[0.65rem] text-danger uppercase'>
														not in paste
													</span>
												)}
											</span>
											<span className='font-mono text-xs text-muted'>
												{`${move.count} · ${Math.round(move.pct)}%`}
											</span>
										</span>
										<span className='h-1.5 overflow-hidden rounded-full bg-surface-raised'>
											<span
												className={cn(
													'block h-full rounded-full',
													move.inPaste ? 'bg-accent' : 'bg-danger/70'
												)}
												style={{ width: `${move.pct}%` }}
											/>
										</span>
									</li>
								))}
							</ul>
						) : (
							<p className='text-sm text-subtle'>No moves recorded yet.</p>
						)}
					</section>
				))}
			</div>
		</Card>
	);
};
