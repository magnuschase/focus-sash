import type { PlannedOpponent } from '@focus-sash/contracts';
import { PlanLinks } from './PlanLinks';

/** How a plan's game should go: its notes, then its replays and videos. */
export const PlanNotes = ({
	plan: { notes, links },
}: {
	plan: Pick<PlannedOpponent['plans'][number], 'notes' | 'links'>;
}) => (
	<div className='flex min-w-0 flex-col gap-2'>
		{(notes || !links.length) && (
			<p className='text-sm wrap-anywhere whitespace-pre-wrap text-muted'>{notes || 'No notes.'}</p>
		)}
		<PlanLinks links={links} />
	</div>
);
