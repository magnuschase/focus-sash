'use client';

import {
	MATCH_RESULT,
	MATCH_SOURCE,
	type MatchResult,
	type MatchSource,
} from '@focus-sash/contracts';
import { useArchetypes } from '@focus-sash/hooks';
import { FormFieldWrapper, InputFormField, MultiCombobox, SelectFormField } from '@focus-sash/ui';
import { MATCH_SOURCE_LABEL } from '@/lib/matchSourceLabel';
import { SpeciesMultiCombobox } from '../Notebook/SpeciesMultiCombobox';
import { ColorDot } from '../Palette/ColorDot';
import type { IGameFilterValues } from './GameFilterValues.interface';

const ALL = 'all';

const RESULT_OPTIONS = [
	{ value: ALL, label: 'All results' },
	{ value: MATCH_RESULT.Win, label: 'Wins' },
	{ value: MATCH_RESULT.Loss, label: 'Losses' },
];

const BEST_OF_OPTIONS = [
	{ value: ALL, label: 'Bo1 and Bo3' },
	{ value: '3', label: 'Bo3 only' },
	{ value: '1', label: 'Bo1 only' },
];

const SOURCE_OPTIONS = [
	{ value: ALL, label: 'All sources' },
	...Object.values(MATCH_SOURCE).map((source) => ({
		value: source,
		label: MATCH_SOURCE_LABEL[source],
	})),
];

/** The filters a team's games and matches share; archetypes are those of the team's format. */
export const GameFilters = ({
	formatId,
	values,
	onChange,
}: {
	formatId: string | undefined;
	values: IGameFilterValues;
	onChange: (values: IGameFilterValues) => void;
}) => {
	const { data: archetypes } = useArchetypes({ formatId, page: 1, pageSize: 100 });
	const colors = new Map(
		(archetypes?.items ?? []).map((archetype) => [archetype.id, archetype.color])
	);
	const set = (changed: Partial<IGameFilterValues>) => onChange({ ...values, ...changed });

	return (
		// The fields share one bottom line, even when a label wraps.
		<div className='grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-[repeat(auto-fit,minmax(10rem,1fr))]'>
			<SelectFormField
				name='result'
				label='Result'
				options={RESULT_OPTIONS}
				resetValue={ALL}
				value={values.result ?? ALL}
				onChange={(value) => set({ result: value === ALL ? null : (value as MatchResult) })}
				error={null}
			/>
			<SelectFormField
				name='bestOf'
				label='Best of'
				options={BEST_OF_OPTIONS}
				resetValue={ALL}
				value={values.bestOf ? String(values.bestOf) : ALL}
				onChange={(value) => set({ bestOf: value === ALL ? null : (Number(value) as 1 | 3) })}
				error={null}
			/>
			<SelectFormField
				name='source'
				label='Source'
				options={SOURCE_OPTIONS}
				resetValue={ALL}
				value={values.source ?? ALL}
				onChange={(value) => set({ source: value === ALL ? null : (value as MatchSource) })}
				error={null}
			/>
			<FormFieldWrapper name='tags' label='Tags' error={null}>
				<MultiCombobox
					id='tags'
					placeholder='Any tag'
					searchPlaceholder='Search tags…'
					emptyLabel='No tags in this format'
					options={(archetypes?.items ?? []).map((archetype) => ({
						value: archetype.id,
						label: archetype.name,
					}))}
					renderOption={(option) => (
						<span className='flex min-w-0 items-center gap-2'>
							<ColorDot color={colors.get(option.value) ?? null} />
							{option.label}
						</span>
					)}
					// One line, however many are picked: a match with any of them is shown.
					renderValue={(selected) => (
						<>
							{selected.map((option) => (
								<ColorDot key={option.value} color={colors.get(option.value) ?? null} />
							))}
							<span className='truncate'>
								{selected.map((option) => option.label).join(' or ')}
							</span>
						</>
					)}
					value={values.archetypeIds}
					onChange={(archetypeIds) => set({ archetypeIds })}
				/>
			</FormFieldWrapper>
			<InputFormField
				name='opponent'
				label='Opponent, tournament or title'
				placeholder='e.g. Sunday Cup R3'
				value={values.opponent}
				onChange={(value) => set({ opponent: value })}
				error={null}
			/>
			<FormFieldWrapper name='opponentPokemon' label="Opponent's Pokémon" error={null}>
				<SpeciesMultiCombobox
					id='opponentPokemon'
					placeholder='Any Pokémon'
					value={values.opponentPokemon}
					onChange={(opponentPokemon) => set({ opponentPokemon })}
				/>
			</FormFieldWrapper>
		</div>
	);
};
