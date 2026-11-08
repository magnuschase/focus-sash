'use client';

import { FieldError, MonoLabel } from '@focus-sash/ui';
import { Fragment, type ReactNode } from 'react';
import { Controller, useFormContext, useWatch } from 'react-hook-form';
import type { OpponentTeamFormValues } from '@/lib/schemas/matches/opponentTeamForm.schema';
import { AbilityCombobox } from './AbilityCombobox';
import { ItemCombobox } from './ItemCombobox';
import { MoveCombobox } from './MoveCombobox';
import { NatureCombobox } from './NatureCombobox';
import { SpeciesCombobox } from './SpeciesCombobox';
import { StatPointsCell } from './StatPointsCell';

const SLOTS = [0, 1, 2, 3, 4, 5] as const;
const MOVES = [0, 1, 2, 3] as const;

/** One row of the grid: its label, then one cell per slot of their six. */
const Row = ({
	label,
	cell,
}: {
	label: string;
	cell: (slot: (typeof SLOTS)[number]) => ReactNode;
}) => (
	<>
		<MonoLabel className='self-center'>{label}</MonoLabel>
		{SLOTS.map((slot) => (
			<Fragment key={slot}>{cell(slot)}</Fragment>
		))}
	</>
);

/**
 * The opponent's six as columns, with a row for each part of their sets: Pokémon, item, ability,
 * nature and four moves, every cell picked from the dex. Scrolls sideways on narrow screens. Works in
 * any form with an `opponentTeam`; `withStatPoints` adds a row for their Stat Points.
 */
export const OpponentTeamGrid = ({ withStatPoints = false }: { withStatPoints?: boolean }) => {
	const { control } = useFormContext<{ opponentTeam: OpponentTeamFormValues }>();
	const team = useWatch({ control, name: 'opponentTeam' });
	const of = (slot: number) =>
		`#${slot + 1}${team[slot]?.mon ? ` (${team[slot]?.mon?.name})` : ''}`;

	return (
		<section aria-label='Opponent team' className='overflow-x-auto pb-1'>
			<div className='grid min-w-[60rem] grid-cols-[5.5rem_repeat(6,minmax(0,1fr))] gap-2'>
				<Row
					label='Pokémon'
					cell={(slot) => (
						<Controller
							control={control}
							name={`opponentTeam.${slot}.mon`}
							render={({ field, fieldState }) => (
								<span className='flex min-w-0 flex-col gap-1'>
									<SpeciesCombobox
										label={`Pokémon #${slot + 1}`}
										size='sm'
										value={field.value}
										onChange={field.onChange}
										taken={team.flatMap((other, index) =>
											index !== slot && other.mon ? [other.mon.speciesId] : []
										)}
										invalid={fieldState.invalid}
									/>
									{fieldState.error && <FieldError errors={[fieldState.error]} />}
								</span>
							)}
						/>
					)}
				/>
				<Row
					label='Item'
					cell={(slot) => (
						<Controller
							control={control}
							name={`opponentTeam.${slot}.item`}
							render={({ field }) => (
								<ItemCombobox
									label={`Item of ${of(slot)}`}
									value={field.value}
									onChange={field.onChange}
								/>
							)}
						/>
					)}
				/>
				<Row
					label='Ability'
					cell={(slot) => (
						<Controller
							control={control}
							name={`opponentTeam.${slot}.ability`}
							render={({ field }) => (
								<AbilityCombobox
									label={`Ability of ${of(slot)}`}
									speciesId={team[slot]?.mon?.speciesId ?? null}
									value={field.value}
									onChange={field.onChange}
								/>
							)}
						/>
					)}
				/>
				<Row
					label='Nature'
					cell={(slot) => (
						<Controller
							control={control}
							name={`opponentTeam.${slot}.nature`}
							render={({ field }) => (
								<NatureCombobox
									label={`Nature of ${of(slot)}`}
									value={field.value}
									onChange={field.onChange}
								/>
							)}
						/>
					)}
				/>
				{MOVES.map((move) => (
					<Row
						key={move}
						label={`Move ${move + 1}`}
						cell={(slot) => (
							<Controller
								control={control}
								name={`opponentTeam.${slot}.moves.${move}`}
								render={({ field }) => (
									<MoveCombobox
										label={`Move ${move + 1} of ${of(slot)}`}
										value={field.value}
										onChange={field.onChange}
										taken={(team[slot]?.moves ?? []).filter((_, index) => index !== move)}
									/>
								)}
							/>
						)}
					/>
				))}
				{withStatPoints && (
					<Row
						label='Stat Points'
						cell={(slot) => (
							<StatPointsCell slot={slot} name={of(slot)} disabled={!team[slot]?.mon} />
						)}
					/>
				)}
			</div>
		</section>
	);
};
