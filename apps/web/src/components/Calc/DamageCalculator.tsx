'use client';

import { calculateDamage } from '@focus-sash/calc';
import { useMemo } from 'react';
import type { ICalculatorMatch } from './CalculatorMatch.interface';
import { FieldPanel } from './FieldPanel';
import { PokemonPanel } from './PokemonPanel';
import { ResultsPanel } from './ResultsPanel';
import { useCalculator } from './useCalculator';

/** The results on top; below them the first Pokémon, the field and the second Pokémon. */
export const DamageCalculator = ({
	match,
	saveLabel,
	onSaveResult,
}: {
	/** Runs calcs for a match; the active team and the saved opponent slots otherwise. */
	match?: ICalculatorMatch;
	saveLabel?: string;
	onSaveResult?: (summary: string) => unknown;
}) => {
	const { team, opponent, opponentMembers, state, setPokemon, pickSet, setField, toggleLocked } =
		useCalculator(match);
	const [left, right] = state.sides;
	const result = useMemo(
		() => calculateDamage(left.pokemon, right.pokemon, state.field),
		[left.pokemon, right.pokemon, state.field]
	);

	return (
		<div className='flex flex-col gap-4'>
			<ResultsPanel
				result={result}
				names={[left.pokemon.forme, right.pokemon.forme]}
				shown={state.locked ?? result.best}
				locked={state.locked}
				onSelect={toggleLocked}
				saveLabel={saveLabel}
				onSaveResult={onSaveResult}
			/>
			<div className='grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)_minmax(0,1fr)]'>
				<PokemonPanel
					title='Pokémon 1'
					pokemon={left.pokemon}
					selection={left.selection}
					team={team}
					opponentMoves={right.pokemon.moves}
					finalSpeed={result.speeds[0]}
					onChange={(pokemon) => setPokemon(0, pokemon)}
					onPickSet={(value) => pickSet(0, value)}
				/>
				<FieldPanel field={state.field} onChange={setField} />
				<PokemonPanel
					title='Pokémon 2'
					pokemon={right.pokemon}
					selection={right.selection}
					team={team}
					opponent={opponent}
					opponentMembers={opponentMembers}
					opponentMoves={left.pokemon.moves}
					finalSpeed={result.speeds[1]}
					onChange={(pokemon) => setPokemon(1, pokemon)}
					onPickSet={(value) => pickSet(1, value)}
				/>
			</div>
		</div>
	);
};
