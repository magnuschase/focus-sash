'use client';

import { PLANNED_OPPONENT_SOURCE, type PlannedOpponent } from '@focus-sash/contracts';
import { Button, cn } from '@focus-sash/ui';
import { ArrowDown, ArrowUp, ChevronDown, Pencil } from 'lucide-react';
import Link from 'next/link';
import { PALETTE_TINTS } from '@/lib/palette/paletteTints';
import { InlineDeleteButton } from '../Team/InlineDeleteButton';
import { MonSprites } from '../Team/MonSprites';
import { OpponentSets } from './OpponentSets';
import { PlanList } from './PlanList';
import { PlannedCalcButton } from './PlannedCalcButton';
import { PlannedMatches } from './PlannedMatches';
import { PlannedRecord } from './PlannedRecord';

const badge =
	'rounded bg-surface-raised px-1.5 py-0.5 font-mono text-[0.65rem] tracking-wider text-muted uppercase';

/**
 * An opposing team of the planner: its name, six and record, and when open its notes, sets, plans
 * and the matches against it. It moves up or down when `onMove` is given.
 */
export const PlannedOpponentCard = ({
	planned,
	expanded,
	onToggle,
	onMove,
	onDelete,
}: {
	planned: PlannedOpponent;
	expanded: boolean;
	onToggle: () => void;
	/** Missing while the planner cannot be reordered, e.g. while it is filtered. */
	onMove?: { up: (() => void) | null; down: (() => void) | null };
	onDelete: () => Promise<unknown>;
}) => {
	const contentId = `planned-${planned.id}`;
	return (
		<article
			className={cn(
				'rounded-xl border border-border/70 bg-background/60',
				// Its colour marks the card's edge.
				planned.color && ['border-l-4', PALETTE_TINTS[planned.color].edge]
			)}
		>
			<header className='flex flex-wrap items-center gap-x-4 gap-y-3 p-4'>
				<button
					type='button'
					aria-expanded={expanded}
					aria-controls={contentId}
					onClick={onToggle}
					className='flex min-w-0 flex-1 basis-56 items-start gap-2 text-left'
				>
					<ChevronDown
						aria-hidden
						className={cn(
							'mt-1 size-4 shrink-0 text-muted transition-transform',
							!expanded && '-rotate-90'
						)}
					/>
					<span className='flex min-w-0 flex-col gap-1'>
						<span className='truncate font-heading' title={planned.name}>
							{planned.name}
						</span>
						<span className='flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted'>
							<PlannedRecord games={planned.games} />
							{planned.archetypes.map((archetype) => (
								<span
									key={archetype.id}
									className={cn(
										badge,
										archetype.color && ['text-foreground', PALETTE_TINTS[archetype.color].tag]
									)}
								>
									{archetype.name}
								</span>
							))}
							{planned.source === PLANNED_OPPONENT_SOURCE.FromMatch && (
								<span className={badge}>from a match</span>
							)}
						</span>
					</span>
				</button>
				<MonSprites mons={planned.opponentTeam.map((member) => member.mon)} size={36} />
				<span className='flex items-center gap-1'>
					{onMove && (
						<>
							<Button
								type='button'
								size='sm'
								variant='ghost'
								aria-label={`Move ${planned.name} up`}
								disabled={!onMove.up}
								onClick={onMove.up ?? undefined}
							>
								<ArrowUp aria-hidden />
							</Button>
							<Button
								type='button'
								size='sm'
								variant='ghost'
								aria-label={`Move ${planned.name} down`}
								disabled={!onMove.down}
								onClick={onMove.down ?? undefined}
							>
								<ArrowDown aria-hidden />
							</Button>
						</>
					)}
					<PlannedCalcButton planned={planned} />
					<Button asChild size='sm' variant='ghost'>
						<Link
							href={`/teams/${planned.teamId}/planner/${planned.id}`}
							aria-label={`Edit ${planned.name}`}
						>
							<Pencil aria-hidden />
						</Link>
					</Button>
					<InlineDeleteButton
						label={`Delete ${planned.name} from the planner`}
						confirmLabel='Delete?'
						onConfirm={onDelete}
					/>
				</span>
			</header>
			{expanded && (
				<div id={contentId} className='flex flex-col gap-5 border-t border-border/70 p-4'>
					{planned.notes && (
						<p className='text-sm whitespace-pre-wrap text-muted'>{planned.notes}</p>
					)}
					<OpponentSets team={planned.opponentTeam} />
					<PlanList planned={planned} />
					<PlannedMatches teamId={planned.teamId} matches={planned.matches} />
				</div>
			)}
		</article>
	);
};
