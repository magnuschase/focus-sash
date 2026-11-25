import type { Match } from '@focus-sash/contracts';
import { Button, MonoLabel, Tooltip, TooltipContent, TooltipTrigger } from '@focus-sash/ui';
import { ExternalLink, MonitorPlay, Pencil } from 'lucide-react';
import Link from 'next/link';
import { formatPlayedAt } from '@/lib/formatPlayedAt';
import { FitBadge } from './FitBadge';
import { InlineDeleteButton } from './InlineDeleteButton';
import { MatchTags } from './MatchTags';
import { MonSprites } from './MonSprites';
import { PickRow } from './PickRow';
import { ResultPill } from './ResultPill';
import { SelectCheckbox } from './SelectCheckbox';
import { SourceBadge } from './SourceBadge';

/** A Bo3 set or a Bo1 game: its games with both sides' picks, the opponent's six and notes. */
export const MatchCard = ({
	match,
	filedUnder,
	selected,
	onToggle,
	onDelete,
	onKeep,
}: {
	match: Match;
	/** Shown in lists across teams. */
	filedUnder?: { id: string; name: string };
	selected: boolean;
	onToggle: () => void;
	onDelete: () => Promise<unknown>;
	/** Keeps a match outside its team in it; offered where such matches are listed. */
	onKeep?: () => void;
}) => {
	const numbers = Array.from({ length: match.bestOf }, (_, index) => index + 1);

	return (
		<article className='flex flex-col gap-4 rounded-xl border border-border/70 bg-background/60 p-4'>
			<header className='flex flex-wrap items-center justify-between gap-3'>
				{/*
				 * From sm up, one line: the title gives way first (whole in its tooltip), then the
				 * opponent's name. On a phone, the title has a line of its own.
				 */}
				<span className='flex min-w-0 flex-1 basis-72 flex-wrap items-center gap-x-3 gap-y-1 sm:flex-nowrap'>
					<SelectCheckbox
						checked={selected}
						onChange={onToggle}
						label={`Select the match against ${match.opponentName}`}
					/>
					<span className='shrink-0 whitespace-nowrap'>
						<ResultPill
							result={match.result}
							score={match.bestOf === 3 ? match.score : undefined}
						/>
					</span>
					<span className='min-w-0 truncate font-heading text-lg' title={match.opponentName}>
						{`vs ${match.opponentName}`}
					</span>
					{match.roundLabel && (
						<Tooltip>
							<TooltipTrigger asChild>
								<span className='basis-full text-sm wrap-anywhere text-muted sm:min-w-0 sm:flex-1 sm:basis-0 sm:truncate'>
									{match.roundLabel}
								</span>
							</TooltipTrigger>
							<TooltipContent>{match.roundLabel}</TooltipContent>
						</Tooltip>
					)}
					{filedUnder && (
						<span className='shrink-0 text-sm whitespace-nowrap text-muted'>
							{'in '}
							<Link href={`/teams/${filedUnder.id}/matches`} className='text-link hover:underline'>
								{filedUnder.name}
							</Link>
						</span>
					)}
				</span>
				<span className='flex flex-wrap items-center gap-2 text-xs text-muted'>
					<FitBadge fit={match.fit} fitTeamId={match.fitTeamId} />
					<SourceBadge source={match.source} />
					{formatPlayedAt(match.playedAt)}
					{onKeep && (
						<Button size='sm' variant='ghost' onClick={onKeep}>
							Keep in team
						</Button>
					)}
					<Button asChild size='sm' variant='ghost' className='w-8 px-0'>
						<Link
							href={`/teams/${match.teamId}/matches/${match.id}`}
							aria-label={`Edit the match against ${match.opponentName}`}
							title='Edit'
						>
							<Pencil aria-hidden />
						</Link>
					</Button>
					<InlineDeleteButton
						label={`Delete the match against ${match.opponentName}`}
						confirmLabel={match.games.length > 1 ? 'Delete set?' : 'Delete?'}
						onConfirm={onDelete}
					/>
				</span>
			</header>
			<MatchTags tags={match.tags} />
			{/* Fixed column widths, so the sections line up from one card to the next. */}
			<div className='grid gap-4 lg:grid-cols-[minmax(0,1fr)_16rem]'>
				<ol className='flex flex-col gap-2'>
					{numbers.map((number) => {
						const game = match.games.find((candidate) => candidate.gameNumber === number);
						return game ? (
							<li
								key={number}
								className='grid grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)] items-start gap-3 rounded-lg bg-surface-raised px-3 py-2.5 sm:grid-cols-[7rem_minmax(0,1fr)_minmax(0,1fr)]'
							>
								<span className='flex flex-col items-start gap-1'>
									<span className='text-sm'>{`Game ${number}`}</span>
									<span className='flex items-center gap-2'>
										<ResultPill result={game.result} />
										{game.replayUrl && (
											<a
												href={game.replayUrl}
												target='_blank'
												rel='noreferrer'
												aria-label={`Replay of game ${number}`}
												className='text-link hover:underline'
											>
												<ExternalLink aria-hidden className='size-3.5' />
											</a>
										)}
										{game.videoUrl && (
											<a
												href={game.videoUrl}
												target='_blank'
												rel='noreferrer'
												aria-label={`Video of game ${number}`}
												className='text-link hover:underline'
											>
												<MonitorPlay aria-hidden className='size-3.5' />
											</a>
										)}
									</span>
								</span>
								<span className='flex flex-col gap-1'>
									<MonoLabel>You</MonoLabel>
									<PickRow picks={game.picks} size={28} stacked />
								</span>
								<span className='flex flex-col gap-1'>
									<MonoLabel>Them</MonoLabel>
									<PickRow picks={game.opponentPicks} size={28} stacked />
								</span>
							</li>
						) : (
							<li
								key={number}
								className='rounded-lg border border-dashed border-border px-3 py-2.5 text-sm text-subtle'
							>
								{`Game ${number} — not played`}
							</li>
						);
					})}
				</ol>
				<div className='flex flex-col gap-2'>
					<MonoLabel>Opponent team</MonoLabel>
					<MonSprites mons={match.opponentSix} />
					{match.fit !== null && match.fit !== 'TEAM' && (
						<>
							<MonoLabel className='mt-2'>Your six in team preview</MonoLabel>
							<MonSprites mons={match.playerSix} />
						</>
					)}
				</div>
			</div>
			{match.notes && (
				<p className='text-sm wrap-anywhere whitespace-pre-wrap text-muted'>{match.notes}</p>
			)}
		</article>
	);
};
