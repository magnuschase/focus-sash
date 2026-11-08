'use client';

import { PokemonSprite, cn } from '@focus-sash/ui';
import type { CalcMember } from '@/lib/calc/CalcMember.type';
import { calcMemberValue } from '@/lib/calc/calcMemberValue';
import { teamMemberToPokemon } from '@/lib/calc/teamMemberToPokemon';

const SPRITE_SIZE = 36;

/** A team's sprites beside a Pokémon, to load any of them with one click. */
export const TeamSlots = ({
	label,
	source = 'team',
	members,
	selection,
	onPick,
}: {
	label: string;
	source?: 'team' | 'opponent';
	members: CalcMember[];
	selection: string;
	onPick: (value: string) => void;
}) => (
	<div className='flex flex-wrap gap-1' role='group' aria-label={label}>
		{members.map((member, index) => {
			const value = calcMemberValue(source, index);
			const isKnown = teamMemberToPokemon(member) !== null;
			const description = isKnown
				? `Load ${member.species.name}`
				: `${member.species.name} is not in Champions`;
			return (
				<button
					key={value}
					type='button'
					disabled={!isKnown}
					aria-pressed={selection === value}
					aria-label={description}
					title={description}
					className={cn(
						'rounded-md border border-transparent p-0.5 transition-colors hover:border-border',
						'disabled:cursor-not-allowed disabled:opacity-40',
						selection === value && 'border-accent/60 bg-accent-muted'
					)}
					onClick={() => onPick(value)}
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
