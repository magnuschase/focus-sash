'use client';

import type { Team, TeamMember } from '@focus-sash/contracts';
import { PokemonSprite, cn } from '@focus-sash/ui';
import { teamMemberToPokemon } from '@/lib/calc/teamMemberToPokemon';

const SPRITE_SIZE = 36;

/** The active team's six beside a Pokémon, to load any of them with one click. */
export const TeamSlots = ({
	team,
	currentSlot,
	onPick,
}: {
	team: Team;
	currentSlot: number | null;
	onPick: (member: TeamMember) => void;
}) => (
	<div className='flex flex-wrap gap-1' role='group' aria-label={`${team.name}: load a member`}>
		{team.members.map((member) => {
			const isKnown = teamMemberToPokemon(member) !== null;
			const description = isKnown
				? `Load ${member.species.name}`
				: `${member.species.name} is not in Champions`;
			return (
				<button
					key={member.slot}
					type='button'
					disabled={!isKnown}
					aria-pressed={currentSlot === member.slot}
					aria-label={description}
					title={description}
					className={cn(
						'rounded-md border border-transparent p-0.5 transition-colors hover:border-border',
						'disabled:cursor-not-allowed disabled:opacity-40',
						currentSlot === member.slot && 'border-accent/60 bg-accent-muted'
					)}
					onClick={() => onPick(member)}
				>
					<PokemonSprite
						spriteId={member.species.spriteId}
						name={member.species.name}
						size={SPRITE_SIZE}
					/>
				</button>
			);
		})}
	</div>
);
