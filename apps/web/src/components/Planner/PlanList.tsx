import type { PlannedOpponent } from '@focus-sash/contracts';
import { MonoLabel } from '@focus-sash/ui';
import Link from 'next/link';
import { MonSprites } from '../Team/MonSprites';

/** The plans against an opposing team: leads, back and notes of each. */
export const PlanList = ({ planned }: { planned: PlannedOpponent }) => (
	<section className='flex flex-col gap-2'>
		<MonoLabel>Plans</MonoLabel>
		{planned.plans.length ? (
			<ol className='flex flex-col gap-2'>
				{planned.plans.map((plan, index) => (
					<li
						key={plan.id}
						className='grid items-start gap-3 rounded-lg border border-border/70 p-3 sm:grid-cols-[auto_auto_minmax(0,1fr)]'
					>
						<span className='flex flex-col gap-1'>
							<span className='font-mono text-[0.65rem] tracking-wider text-subtle uppercase'>
								{`${index + 1} · lead`}
							</span>
							<MonSprites mons={plan.leads} size={36} />
						</span>
						<span className='flex flex-col gap-1'>
							<span className='font-mono text-[0.65rem] tracking-wider text-subtle uppercase'>
								back
							</span>
							<MonSprites mons={plan.back} size={36} />
						</span>
						<p className='text-sm wrap-anywhere whitespace-pre-wrap text-muted'>
							{plan.notes || 'No notes.'}
						</p>
					</li>
				))}
			</ol>
		) : (
			<p className='text-sm text-muted'>
				No plans yet.{' '}
				<Link
					href={`/teams/${planned.teamId}/planner/${planned.id}#plans`}
					className='text-link hover:underline'
				>
					Add one
				</Link>
			</p>
		)}
	</section>
);
