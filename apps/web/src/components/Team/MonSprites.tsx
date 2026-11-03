import { PokemonSprite, cn } from '@focus-sash/ui';

export interface IShownMon {
	name: string;
	spriteId: string | null;
	megaEvolved?: boolean;
}

/**
 * A row of sprites, e.g. picks or an opponent's six; a mega evolution gets an accent ring, a species
 * without a sprite shows its name.
 */
export const MonSprites = ({ mons, size = 36 }: { mons: IShownMon[]; size?: number }) =>
	mons.length ? (
		<span className='inline-flex flex-wrap items-center gap-1'>
			{mons.map((mon, index) => (
				<span
					// A species can show up twice (e.g. both sides' picks in one row); position keeps keys unique.
					key={`${mon.name}-${index}`}
					className={cn('rounded-md', mon.megaEvolved && 'ring-1 ring-accent-soft')}
					title={mon.megaEvolved ? `${mon.name} (mega evolved)` : mon.name}
				>
					{mon.spriteId ? (
						<PokemonSprite spriteId={mon.spriteId} name={mon.name} size={size} />
					) : (
						<span className='px-1 text-xs text-muted'>{mon.name}</span>
					)}
				</span>
			))}
		</span>
	) : (
		<span className='text-sm text-subtle'>—</span>
	);
