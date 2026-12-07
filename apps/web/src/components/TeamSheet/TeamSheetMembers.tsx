import { PokemonSprite } from '@focus-sash/ui';
import type { CalcMember } from '@/lib/calc/CalcMember.type';
import { toTeamListPokemon } from '@/lib/teamList/toTeamListPokemon';

const TEAM_SIZE = 6;
const STAT_LABELS = ['HP', 'Atk', 'Def', 'SpA', 'SpD', 'Spe'];

/** What a set does not say, so the sheet leaves it open. */
const missingOf = ({
	statAlignment,
	ability,
	item,
	moves,
	stats,
}: ReturnType<typeof toTeamListPokemon>) =>
	[
		!statAlignment && 'stat alignment',
		!ability && 'ability',
		!item && 'item',
		moves.length < 4 && 'moves',
		!stats && 'stats',
	].filter(Boolean);

/** The six as the team sheet will have them, to check before it is printed. */
export const TeamSheetMembers = ({ members }: { members: CalcMember[] }) => (
	<div className='flex flex-col gap-3'>
		<ul className='grid gap-3 sm:grid-cols-2' aria-label='Team on the sheet'>
			{members.map((member, index) => {
				const pokemon = toTeamListPokemon(member);
				const missing = missingOf(pokemon);
				return (
					<li
						// A paste may hold the same species twice.
						key={`${index}-${pokemon.name}`}
						className='flex gap-3 rounded-xl border border-border/70 bg-background/60 p-4 text-sm'
					>
						<PokemonSprite spriteId={member.species.spriteId} name={pokemon.name} size={48} />
						<div className='flex min-w-0 flex-col gap-1'>
							<span className='font-heading text-base'>{pokemon.name}</span>
							<span className='text-muted'>
								{[pokemon.statAlignment, pokemon.ability, pokemon.item].filter(Boolean).join(' · ')}
							</span>
							<span>{pokemon.moves.join(', ')}</span>
							{pokemon.stats && (
								<span className='font-mono text-xs text-muted'>
									{pokemon.stats.map((stat, stats) => `${stat} ${STAT_LABELS[stats]}`).join(' / ')}
								</span>
							)}
							{missing.length > 0 && (
								<span className='text-xs text-danger'>{`Left empty: ${missing.join(', ')}`}</span>
							)}
						</div>
					</li>
				);
			})}
		</ul>
		{members.length < TEAM_SIZE && (
			<p role='status' className='text-sm text-danger'>
				{`Only ${members.length} of 6 Pokémon: the other boxes stay empty. A Pokémon the dex does not know is left out.`}
			</p>
		)}
	</div>
);
