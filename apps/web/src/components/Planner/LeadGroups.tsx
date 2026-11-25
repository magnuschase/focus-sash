import type { PlannedOpponent, StatsMon } from '@focus-sash/contracts';
import { MonoLabel } from '@focus-sash/ui';
import Link from 'next/link';
import { ColorDot } from '../Palette/ColorDot';
import { MonSprites } from '../Team/MonSprites';

interface ILeadGroup {
	leads: StatsMon[];
	entries: Array<{ planned: PlannedOpponent; plan: PlannedOpponent['plans'][number] }>;
}

/** The plans of the planner by the pair they lead with, the most planned pairs first. */
const groupByLeads = (items: PlannedOpponent[]): ILeadGroup[] => {
	const groups = new Map<string, ILeadGroup>();
	items.forEach((planned) =>
		planned.plans.forEach((plan) => {
			const leads = [...plan.leads].sort((a, b) => a.name.localeCompare(b.name));
			const key = leads.map((mon) => mon.speciesId).join('+');
			const group = groups.get(key) ?? { leads, entries: [] };
			group.entries.push({ planned, plan });
			groups.set(key, group);
		})
	);
	return [...groups.values()].sort((a, b) => b.entries.length - a.entries.length);
};

/** Which teams of the planner each lead pair is planned against, with the back and notes. */
export const LeadGroups = ({ items }: { items: PlannedOpponent[] }) => {
	const groups = groupByLeads(items);
	if (!groups.length) {
		return (
			<p className='rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted'>
				No plans yet: add plans to the opponent teams to see them by the pair they lead with.
			</p>
		);
	}
	return (
		<div className='flex flex-col gap-4'>
			<p className='text-sm text-muted'>
				{`${groups.length} lead ${groups.length === 1 ? 'pair' : 'pairs'} across ${groups.reduce((sum, group) => sum + group.entries.length, 0)} plans.`}
			</p>
			{groups.map((group) => (
				<section
					key={group.leads.map((mon) => mon.speciesId).join('+')}
					aria-label={`Leading with ${group.leads.map((mon) => mon.name).join(' and ')}`}
					className='flex flex-col gap-3 rounded-xl border border-border/70 bg-background/60 p-4'
				>
					<header className='flex flex-wrap items-center gap-3'>
						<MonSprites mons={group.leads} size={44} />
						<span className='flex flex-col'>
							<span className='font-heading'>{group.leads.map((mon) => mon.name).join(' + ')}</span>
							<span className='text-xs text-muted'>
								{`against ${group.entries.length} ${group.entries.length === 1 ? 'team' : 'teams'}`}
							</span>
						</span>
					</header>
					<ul className='flex flex-col gap-2'>
						{group.entries.map(({ planned, plan }) => (
							<li
								key={plan.id}
								className='grid items-start gap-3 rounded-lg border border-border/70 p-3 md:grid-cols-[minmax(0,14rem)_auto_minmax(0,1fr)]'
							>
								<span className='flex min-w-0 flex-col gap-1'>
									<span className='flex min-w-0 items-center gap-2'>
										<ColorDot color={planned.color} />
										<Link
											href={`/teams/${planned.teamId}/planner/${planned.id}`}
											className='truncate text-sm hover:underline'
											title={planned.name}
										>
											{planned.name}
										</Link>
									</span>
									<MonSprites mons={planned.opponentTeam.map((member) => member.mon)} size={24} />
								</span>
								<span className='flex flex-col gap-1'>
									<MonoLabel>Back</MonoLabel>
									<MonSprites mons={plan.back} size={32} />
								</span>
								<p className='text-sm wrap-anywhere whitespace-pre-wrap text-muted'>
									{plan.notes || 'No notes.'}
								</p>
							</li>
						))}
					</ul>
				</section>
			))}
		</div>
	);
};
