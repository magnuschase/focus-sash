'use client';

import { spriteIdOf } from '@focus-sash/calc';
import { PokemonSprite, cn } from '@focus-sash/ui';
import { Save, Trash2 } from 'lucide-react';
import { calcMemberValue } from '@/lib/calc/calcMemberValue';
import type { IOpponentSlot } from '@/lib/calc/OpponentSlot.interface';

const SPRITE_SIZE = 36;
const SLOT_ACTION =
	'flex size-5 items-center justify-center rounded text-muted transition-colors hover:bg-surface-raised hover:text-foreground';

/** The opponent's team: load a Pokémon, save the current one over it, or delete it. */
export const OpponentSlots = ({
	slots,
	selection,
	onPick,
	onOverwrite,
	onDelete,
}: {
	slots: IOpponentSlot[];
	selection: string;
	onPick: (value: string) => void;
	onOverwrite: (id: number) => void;
	onDelete: (id: number) => void;
}) => (
	<div className='flex flex-wrap gap-1' role='group' aria-label='Opponent team'>
		{slots.map(({ id, pokemon }) => {
			const value = calcMemberValue('opponent', id);
			return (
				<div key={id} className='flex flex-col items-center'>
					<button
						type='button'
						aria-pressed={selection === value}
						aria-label={`Load ${pokemon.forme}`}
						title={`Load ${pokemon.forme}`}
						className={cn(
							'rounded-md border border-transparent p-0.5 transition-colors hover:border-border',
							selection === value && 'border-accent/60 bg-accent-muted'
						)}
						onClick={() => onPick(value)}
					>
						<PokemonSprite
							spriteId={spriteIdOf(pokemon.forme, pokemon.species)}
							name={pokemon.forme}
							size={SPRITE_SIZE}
						/>
					</button>
					<span className='flex'>
						<button
							type='button'
							aria-label={`Save over ${pokemon.forme}`}
							title='Save the current Pokémon in this slot'
							className={SLOT_ACTION}
							onClick={() => onOverwrite(id)}
						>
							<Save aria-hidden className='size-3' />
						</button>
						<button
							type='button'
							aria-label={`Delete ${pokemon.forme}`}
							title='Delete this slot'
							className={SLOT_ACTION}
							onClick={() => onDelete(id)}
						>
							<Trash2 aria-hidden className='size-3' />
						</button>
					</span>
				</div>
			);
		})}
	</div>
);
