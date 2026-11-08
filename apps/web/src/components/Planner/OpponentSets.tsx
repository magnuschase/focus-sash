import type { PlannedOpponent } from '@focus-sash/contracts';
import { MonoLabel } from '@focus-sash/ui';
import { formatStatSpread } from '@/lib/formatStatSpread';
import { MonSprites } from '../Team/MonSprites';

/** What is known of each set of an opposing team: item, ability, nature, Stat Points and moves. */
export const OpponentSets = ({ team }: { team: PlannedOpponent['opponentTeam'] }) => {
	const known = team.filter(
		(member) => member.item || member.ability || member.nature || member.evs || member.moves.length
	);
	if (!known.length) {
		return null;
	}
	return (
		<section className='flex flex-col gap-2'>
			<MonoLabel>Sets</MonoLabel>
			<ul className='grid gap-2 sm:grid-cols-2 xl:grid-cols-3'>
				{known.map(({ mon, item, ability, nature, evs, moves }) => (
					<li
						key={mon.speciesId}
						className='flex gap-3 rounded-lg border border-border/70 px-3 py-2 text-xs'
					>
						<MonSprites mons={[mon]} size={36} />
						<span className='flex min-w-0 flex-col gap-0.5'>
							<span className='font-heading text-sm'>
								{mon.name}
								{item && <span className='font-sans text-muted'>{` @ ${item}`}</span>}
							</span>
							{(ability || nature) && (
								<span className='text-muted'>{[ability, nature].filter(Boolean).join(' · ')}</span>
							)}
							{evs && <span className='text-muted'>{formatStatSpread(evs)}</span>}
							{moves.length > 0 && <span className='text-muted'>{moves.join(' / ')}</span>}
						</span>
					</li>
				))}
			</ul>
		</section>
	);
};
