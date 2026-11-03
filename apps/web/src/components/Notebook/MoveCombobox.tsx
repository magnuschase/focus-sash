'use client';

import { useDebounceValue, useMoves } from '@focus-sash/hooks';
import { Combobox } from '@focus-sash/ui';
import { useState } from 'react';

const TYPING_DELAY_MS = 250;
const RESULTS = 20;

/** A move out of the dex, searched on the server as the user types; the value is its name. */
export const MoveCombobox = ({
	value,
	onChange,
	label,
	taken = [],
	disabled = false,
}: {
	value: string;
	onChange: (name: string) => void;
	label: string;
	/** The other moves of the Pokémon, which it cannot have twice. */
	taken?: string[];
	disabled?: boolean;
}) => {
	const [search, setSearch] = useState('');
	const query = useDebounceValue(search.trim(), TYPING_DELAY_MS);
	const { data, isFetching } = useMoves({ q: query || undefined, page: 1, pageSize: RESULTS });
	const found = data?.items ?? [];
	const options = [
		...(value && !found.some((move) => move.name === value) ? [{ value, label: value }] : []),
		...found.map((move) => ({
			value: move.name,
			label: move.name,
			disabled: move.name !== value && taken.includes(move.name),
		})),
	];
	const types = new Map(found.map((move) => [move.name, move.type]));

	return (
		<Combobox
			multiline
			contentClassName='w-72'
			aria-label={label}
			options={options}
			value={value || undefined}
			onChange={(name) => onChange(name ?? '')}
			onSearchChange={setSearch}
			isLoading={isFetching && !data}
			disabled={disabled}
			clearable
			size='sm'
			placeholder='—'
			searchPlaceholder='Search moves…'
			emptyLabel='No move by that name'
			renderValue={(option) => option.label}
			renderOption={(option) => (
				<span className='flex min-w-0 items-center justify-between gap-2'>
					<span className='break-words'>{option.label}</span>
					{types.has(option.value) && (
						<span className='text-[0.65rem] text-subtle'>{types.get(option.value)}</span>
					)}
				</span>
			)}
		/>
	);
};
