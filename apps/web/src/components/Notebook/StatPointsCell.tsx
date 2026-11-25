'use client';

import { FieldError } from '@focus-sash/ui';
import { Controller, useFormContext } from 'react-hook-form';
import type { OpponentTeamFormValues } from '@/lib/schemas/matches/opponentTeamForm.schema';
import { StatPointsInputs } from './StatPointsInputs';

/** A Pokémon's Stat Points in a cell of the opponent's grid, with how many are used. */
export const StatPointsCell = ({
	slot,
	name,
	disabled,
}: {
	slot: number;
	name: string;
	disabled: boolean;
}) => {
	const { control } = useFormContext<{ opponentTeam: OpponentTeamFormValues }>();

	return (
		<Controller
			control={control}
			name={`opponentTeam.${slot}.evs`}
			render={({ field, fieldState }) => (
				<span className='flex min-w-0 flex-col gap-1'>
					<StatPointsInputs
						value={field.value}
						onChange={field.onChange}
						name={name}
						disabled={disabled}
					/>
					{fieldState.error && <FieldError errors={[fieldState.error]} />}
				</span>
			)}
		/>
	);
};
