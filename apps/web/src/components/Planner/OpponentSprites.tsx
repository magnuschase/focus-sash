import type { PlannedOpponent } from '@focus-sash/contracts';
import { MonSprites } from '../Team/MonSprites';

/** A planned opponent's six; with a pokepaste link, they open it. */
export const OpponentSprites = ({
	planned,
	size,
}: {
	planned: Pick<PlannedOpponent, 'name' | 'opponentTeam' | 'pasteUrl'>;
	size: number;
}) => {
	const sprites = (
		<MonSprites mons={planned.opponentTeam.map((member) => member.mon)} size={size} />
	);
	return planned.pasteUrl ? (
		<a
			href={planned.pasteUrl}
			target='_blank'
			rel='noreferrer'
			aria-label={`Open the pokepaste of ${planned.name}`}
			title='Open their pokepaste'
			className='inline-flex rounded-md transition-opacity hover:opacity-80 focus-visible:ring-[3px] focus-visible:ring-accent/25 focus-visible:outline-none'
		>
			{sprites}
		</a>
	) : (
		sprites
	);
};
