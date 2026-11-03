'use client';

import {
	MATCH_RESULT,
	MATCH_SOURCE,
	TEAM_FIT,
	type MatchResult,
	type MatchSource,
	type TeamFit,
} from '@focus-sash/contracts';
import { InputFormField, SelectFormField } from '@focus-sash/ui';
import { MATCH_SOURCE_LABEL } from '@/lib/matchSourceLabel';

const ALL = 'all';

export interface IGameFilterValues {
	result: MatchResult | null;
	source: MatchSource | null;
	fit: TeamFit | null;
	/** As typed; turned into a species id for the query. */
	opponentPokemon: string;
	/** Matches only: part of the opponent's name. */
	opponent?: string;
	/** Games only: a move the user's side used. */
	move?: string;
	/** Games only: just the games with a move that is not in the paste. */
	offPaste?: boolean;
}

const RESULT_OPTIONS = [
	{ value: ALL, label: 'All results' },
	{ value: MATCH_RESULT.Win, label: 'Wins' },
	{ value: MATCH_RESULT.Loss, label: 'Losses' },
];
const FIT_OPTIONS = [
	{ value: ALL, label: 'Any six' },
	{ value: TEAM_FIT.Team, label: "This team's six" },
	{ value: TEAM_FIT.OtherTeam, label: "Another team's six" },
	{ value: TEAM_FIT.None, label: 'Fits none of your teams' },
];

const isTeamFit = (value: string | null): value is TeamFit =>
	Object.values(TEAM_FIT).includes(value as TeamFit);

/** The `?fit=` of a link (e.g. from sorting imported games), when it is a valid one. */
export const fitFromSearch = (value: string | null) => (isTeamFit(value) ? value : null);

const MOVE_OPTIONS = [
	{ value: ALL, label: 'Any moves' },
	{ value: 'offPaste', label: 'Not in the paste' },
];

const SOURCE_OPTIONS = [
	{ value: ALL, label: 'All sources' },
	...Object.values(MATCH_SOURCE).map((source) => ({
		value: source,
		label: MATCH_SOURCE_LABEL[source],
	})),
];

/** Result, source, six and opponent filters shared by the team's games and matches. */
export const GameFilters = ({
	values,
	onChange,
}: {
	values: IGameFilterValues;
	onChange: (values: IGameFilterValues) => void;
}) => (
	// The fields share one bottom line, even when a label wraps.
	<div className='grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-[repeat(auto-fit,minmax(10rem,1fr))]'>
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
		<SelectFormField
			name='fit'
			label='Six from team preview'
			options={FIT_OPTIONS}
			value={values.fit ?? ALL}
			onChange={(value) => onChange({ ...values, fit: isTeamFit(value) ? value : null })}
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
		{values.offPaste !== undefined && (
			<SelectFormField
				name='moves'
				label='Moves'
				options={MOVE_OPTIONS}
				value={values.offPaste ? 'offPaste' : ALL}
				onChange={(value) => onChange({ ...values, offPaste: value === 'offPaste' })}
				error={null}
			/>
		)}
		{values.move !== undefined && (
			<InputFormField
				name='move'
				label='Move used'
				placeholder='e.g. Snarl'
				value={values.move}
				onChange={(value) => onChange({ ...values, move: value })}
				error={null}
			/>
		)}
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
