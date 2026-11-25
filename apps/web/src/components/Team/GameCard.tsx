import type { EloChange, PlayedGame } from '@focus-sash/contracts';
import { MonoLabel, Toggle } from '@focus-sash/ui';
import { Check, ExternalLink, MonitorPlay } from 'lucide-react';
import { formatPlayedAt } from '@/lib/formatPlayedAt';
import { FitBadge } from './FitBadge';
import { InlineDeleteButton } from './InlineDeleteButton';
import { MonSprites } from './MonSprites';
import { PickRow } from './PickRow';
import { ResultPill } from './ResultPill';
import { SelectCheckbox } from './SelectCheckbox';
import { SourceBadge } from './SourceBadge';

const formatElo = ({ before, after }: EloChange) => {
	if (before === null || after === null) {
		return before ?? after ?? '—';
	}
	const change = after - before;
	return `${before} → ${after} (${change >= 0 ? '+' : ''}${change})`;
};

const Section = ({ label, children }: { label: string; children: React.ReactNode }) => (
	<div className='flex min-w-0 flex-col gap-1.5'>
		<MonoLabel>{label}</MonoLabel>
		{children}
	</div>
);

/**
 * One game: who, the result, both sides' six and picks, megas and the rating change, and whether
 * the user has gone through it.
 */
export const GameCard = ({
	game,
	selected,
	onToggle,
	onDelete,
	onReview,
}: {
	game: PlayedGame;
	selected: boolean;
	onToggle: () => void;
	onDelete: () => Promise<unknown>;
	onReview: (reviewed: boolean) => void;
}) => {
	const mega = game.picks.find((pick) => pick.megaEvolved);
	const opponentMega = game.opponentPicks.find((pick) => pick.megaEvolved);

	return (
		// Fixed column widths, so the sections line up from one card to the next.
		<article className='relative grid gap-5 rounded-xl border border-border/70 bg-background/60 p-4 pr-12 sm:grid-cols-2 xl:grid-cols-[11rem_minmax(13.5rem,1fr)_10.5rem_10.5rem_12rem]'>
			<InlineDeleteButton
				label={`Delete the game against ${game.opponentName}`}
				confirmLabel='Delete?'
				onConfirm={onDelete}
				className='absolute top-3 right-3'
			/>
			<header className='flex min-w-0 flex-col items-start gap-1.5'>
				<span className='flex items-center gap-2'>
					<SelectCheckbox
						checked={selected}
						onChange={onToggle}
						label={`Select the game against ${game.opponentName}`}
					/>
					<ResultPill result={game.result} />
				</span>
				<span className='max-w-full truncate font-heading' title={game.opponentName}>
					{`vs ${game.opponentName}`}
				</span>
				<span className='text-xs text-muted'>
					{formatPlayedAt(game.playedAt)}
					{game.bestOf === 3 && ` · game ${game.gameNumber}`}
				</span>
				<FitBadge fit={game.fit} fitTeamId={game.fitTeamId} />
				<Toggle
					size='sm'
					variant='outline'
					pressed={game.reviewedAt !== null}
					onPressedChange={onReview}
					aria-label={`Game against ${game.opponentName} reviewed`}
					title={
						game.reviewedAt ? `Reviewed ${formatPlayedAt(game.reviewedAt)}` : 'Mark as reviewed'
					}
				>
					<Check aria-hidden />
					{game.reviewedAt ? 'reviewed' : 'to review'}
				</Toggle>
				<span className='flex items-center gap-2'>
					<SourceBadge source={game.source} />
					{game.replayUrl && (
						<a
							href={game.replayUrl}
							target='_blank'
							rel='noreferrer'
							className='inline-flex items-center gap-1 text-xs text-link hover:underline'
						>
							<ExternalLink aria-hidden className='size-3' />
							replay
						</a>
					)}
					{game.videoUrl && (
						<a
							href={game.videoUrl}
							target='_blank'
							rel='noreferrer'
							className='inline-flex items-center gap-1 text-xs text-link hover:underline'
						>
							<MonitorPlay aria-hidden className='size-3' />
							video
						</a>
					)}
				</span>
			</header>
			<Section label='Opponent team'>
				<MonSprites mons={game.opponentSix} size={32} />
			</Section>
			<Section label='Your picks'>
				<PickRow picks={game.picks} />
			</Section>
			<Section label='Their picks'>
				<PickRow picks={game.opponentPicks} />
			</Section>
			<div className='flex min-w-0 flex-col gap-3 text-xs'>
				<Section label='Mega'>
					<span className='flex items-center gap-2'>
						<MonSprites mons={mega ? [mega] : []} size={28} />
						<span className='text-subtle'>vs</span>
						<MonSprites mons={opponentMega ? [opponentMega] : []} size={28} />
					</span>
				</Section>
				<Section label='Rating'>
					{game.elo ? (
						<>
							<span className='font-mono'>{`you ${formatElo(game.elo.self)}`}</span>
							<span className='font-mono text-muted'>{`opp ${formatElo(game.elo.opponent)}`}</span>
						</>
					) : (
						<span className='text-subtle'>unrated</span>
					)}
				</Section>
			</div>
			{game.offPasteMoves.length > 0 && (
				<div className='col-span-full flex flex-wrap items-center gap-2 text-xs'>
					<MonoLabel>Not in the paste</MonoLabel>
					{game.offPasteMoves.map((move) => (
						<span
							key={`${move.mon.name}-${move.move}`}
							className='inline-flex items-center gap-1 rounded bg-danger/10 px-1.5 py-0.5 text-danger'
							title={move.onTeam ? undefined : `${move.mon.name} is not on this team`}
						>
							{`${move.mon.name}: ${move.move}${move.count > 1 ? ` ×${move.count}` : ''}`}
							{!move.onTeam && ' (not on team)'}
						</span>
					))}
				</div>
			)}
			{game.notes && (
				<p className='col-span-full text-sm wrap-anywhere whitespace-pre-wrap text-muted'>
					{game.notes}
				</p>
			)}
		</article>
	);
};
