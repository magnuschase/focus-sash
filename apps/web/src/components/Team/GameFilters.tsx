'use client';

import {
	MATCH_RESULT,
	MATCH_SOURCE,
	type MatchResult,
	type MatchSource,
} from '@focus-sash/contracts';
import { InputFormField, SelectFormField } from '@focus-sash/ui';
import { MATCH_SOURCE_LABEL } from '@/lib/matchSourceLabel';

const ALL = 'all';

export interface IGameFilterValues {
	result: MatchResult | null;
	source: MatchSource | null;
	/** As typed; turned into a species id for the query. */
	opponentPokemon: string;
	/** Matches only: part of the opponent's name. */
	opponent?: string;
}

const RESULT_OPTIONS = [
	{ value: ALL, label: 'All results' },
	{ value: MATCH_RESULT.Win, label: 'Wins' },
	{ value: MATCH_RESULT.Loss, label: 'Losses' },
];
const SOURCE_OPTIONS = [
	{ value: ALL, label: 'All sources' },
	...Object.values(MATCH_SOURCE).map((source) => ({
		value: source,
		label: MATCH_SOURCE_LABEL[source],
	})),
];

/** Result, source and opponent filters shared by the team's games and matches. */
export const GameFilters = ({
	values,
	onChange,
}: {
	values: IGameFilterValues;
	onChange: (values: IGameFilterValues) => void;
}) => (
	<div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-4'>
		<SelectFormField
			name='result'
			label='Result'
			options={RESULT_OPTIONS}
			value={values.result ?? ALL}
			onChange={(value) =>
				onChange({ ...values, result: value === ALL ? null : (value as MatchResult) })
			}
			error={null}
		/>
		<SelectFormField
			name='source'
			label='Source'
			options={SOURCE_OPTIONS}
			value={values.source ?? ALL}
			onChange={(value) =>
				onChange({ ...values, source: value === ALL ? null : (value as MatchSource) })
			}
			error={null}
		/>
		<InputFormField
			name='opponentPokemon'
			label="Opponent's Pokémon"
			placeholder='e.g. Incineroar'
			value={values.opponentPokemon}
			onChange={(value) => onChange({ ...values, opponentPokemon: value })}
			error={null}
		/>
		{values.opponent !== undefined && (
			<InputFormField
				name='opponent'
				label='Opponent'
				placeholder='Name'
				value={values.opponent}
				onChange={(value) => onChange({ ...values, opponent: value })}
				error={null}
			/>
		)}
	</div>
);
