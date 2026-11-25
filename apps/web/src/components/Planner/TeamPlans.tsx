import type { PlannedOpponent } from '@focus-sash/contracts';
import { MonoLabel, cn } from '@focus-sash/ui';
import { Pencil } from 'lucide-react';
import Link from 'next/link';
import { PALETTE_TINTS } from '@/lib/palette/paletteTints';
import { MonSprites } from '../Team/MonSprites';
import { PlannedCalcButton } from './PlannedCalcButton';
import { PlannedRecord } from './PlannedRecord';
import { PlannedSummaryDialog } from './PlannedSummaryDialog';

const badge =
	'rounded bg-surface-raised px-1.5 py-0.5 font-mono text-[0.65rem] tracking-wider text-muted uppercase';

/**
 * The planner's opposing teams with their plans on show: each team in its colour, then a row for
 * each plan with its leads, its back and how the game should go.
 */
export const TeamPlans = ({ items }: { items: PlannedOpponent[] }) => (
	<div className='flex flex-col gap-4'>
		{items.map((planned) => {
			const editHref = `/teams/${planned.teamId}/planner/${planned.id}`;
			return (
				<section
					key={planned.id}
					aria-label={`Plans against ${planned.name}`}
					className={cn(
						'flex flex-col gap-3 rounded-xl border border-border/70 bg-background/60 p-4',
						planned.color && PALETTE_TINTS[planned.color].card
					)}
				>
					<header className='flex flex-wrap items-center gap-x-4 gap-y-2'>
						<span className='flex min-w-0 flex-1 basis-56 flex-col gap-1'>
							<Link
								href={editHref}
								className='truncate font-heading hover:underline'
								title={planned.name}
							>
								{planned.name}
							</Link>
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
							</span>
						</span>
						<MonSprites mons={planned.opponentTeam.map((member) => member.mon)} size={36} />
						<span className='flex items-center gap-1'>
							<PlannedCalcButton planned={planned} />
							<PlannedSummaryDialog planned={planned} />
						</span>
					</header>
					{planned.plans.length ? (
						<ol className='flex flex-col gap-2'>
							{planned.plans.map((plan) => (
								<li
									key={plan.id}
									className='grid grid-cols-[auto_auto] items-start gap-x-6 gap-y-3 rounded-lg border border-border/70 bg-background/70 p-3 md:grid-cols-[auto_auto_minmax(0,1fr)]'
								>
									<span className='flex flex-col gap-1'>
										<MonoLabel>Lead</MonoLabel>
										<MonSprites mons={plan.leads} size={40} />
									</span>
									<span className='flex flex-col gap-1'>
										<MonoLabel>Back</MonoLabel>
										{plan.back.length ? (
											<MonSprites mons={plan.back} size={40} />
										) : (
											<span className='text-xs text-subtle'>not set</span>
										)}
									</span>
									<span className='col-span-2 flex min-w-0 flex-col gap-1 md:col-span-1'>
										<MonoLabel>Plan</MonoLabel>
										<p className='text-sm wrap-anywhere whitespace-pre-wrap text-muted'>
											{plan.notes || 'No notes.'}
										</p>
									</span>
								</li>
							))}
						</ol>
					) : (
						<p className='flex items-center gap-2 rounded-lg border border-dashed border-border px-3 py-2 text-sm text-muted'>
							No plans yet.
							<Link
								href={`${editHref}#plans`}
								className='inline-flex items-center gap-1 text-link hover:underline'
							>
								<Pencil aria-hidden className='size-3' />
								Add one
							</Link>
						</p>
					)}
				</section>
			);
		})}
	</div>
);
