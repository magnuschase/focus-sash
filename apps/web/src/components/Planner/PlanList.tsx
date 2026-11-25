import type { PlannedOpponent } from '@focus-sash/contracts';
import { MonoLabel } from '@focus-sash/ui';
import Link from 'next/link';
import { MonSprites } from '../Team/MonSprites';
import { PlanNotes } from './PlanNotes';

/** The plans against an opposing team: leads, back, notes and links of each. */
export const PlanList = ({ planned }: { planned: PlannedOpponent }) => (
	<section className='flex flex-col gap-2'>
		<MonoLabel>Plans</MonoLabel>
		{planned.plans.length ? (
			<ol className='flex flex-col gap-2'>
				{planned.plans.map((plan, index) => (
					<li
						key={plan.id}
						className='grid grid-cols-[auto_auto] items-start justify-start gap-x-6 gap-y-3 rounded-lg border border-border/70 p-3 sm:grid-cols-[auto_auto_minmax(0,1fr)]'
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
						{/* Under the lead and the back on a phone, beside them from sm up. */}
						<div className='col-span-2 min-w-0 sm:col-span-1'>
							<PlanNotes plan={plan} />
						</div>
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
