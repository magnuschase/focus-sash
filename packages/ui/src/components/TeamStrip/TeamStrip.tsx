import { cn } from '../../lib/cn';
import { PokemonSprite } from '../PokemonSprite/PokemonSprite';

export interface ITeamStripMember {
	spriteId: string;
	name: string;
}

export interface ITeamStripProps {
	members: ITeamStripMember[];
	size?: number;
	className?: string;
}

/** The active team as a row of sprites (header of every page). */
export const TeamStrip = ({ members, size = 40, className }: ITeamStripProps) => (
	<ul className={cn('flex items-center gap-1', className)} aria-label='Selected team'>
		{members.map((member) => (
			<li key={member.spriteId} className='rounded-lg bg-surface-raised/60 p-0.5'>
				<PokemonSprite spriteId={member.spriteId} name={member.name} size={size} />
			</li>
		))}
	</ul>
);
