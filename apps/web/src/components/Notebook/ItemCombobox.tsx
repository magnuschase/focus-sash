'use client';

import { useDebounceValue, useItems } from '@focus-sash/hooks';
import { Combobox, ItemIcon } from '@focus-sash/ui';
import { useState } from 'react';

const TYPING_DELAY_MS = 250;
const RESULTS = 20;

/**
 * A held item Pokémon Champions has, searched on the server as the user types; the value is its
 * name.
 */
export const ItemCombobox = ({
	value,
	onChange,
	label,
	disabled = false,
}: {
	value: string;
	onChange: (name: string) => void;
	label: string;
	disabled?: boolean;
}) => {
	const [search, setSearch] = useState('');
	const query = useDebounceValue(search.trim(), TYPING_DELAY_MS);
	const { data, isFetching } = useItems({
		q: query || undefined,
		champions: true,
		page: 1,
		pageSize: RESULTS,
	});
	const found = data?.items ?? [];
	const sprites = new Map(found.map((item) => [item.name, item.spriteNum]));
	const options = [
		...(value && !sprites.has(value) ? [{ value, label: value }] : []),
		...found.map((item) => ({ value: item.name, label: item.name })),
	];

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
			searchPlaceholder='Search items…'
			emptyLabel='No item by that name'
			renderOption={(option) => {
				const spriteNum = sprites.get(option.value);
				return (
					<span className='flex min-w-0 items-center gap-2'>
						{spriteNum !== undefined && <ItemIcon spriteNum={spriteNum} name={option.label} />}
						<span className='break-words'>{option.label}</span>
					</span>
				);
			}}
		/>
	);
};
