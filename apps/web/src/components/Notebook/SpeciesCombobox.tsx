'use client';

import { useDebounceValue, useSpecies } from '@focus-sash/hooks';
import { Combobox, PokemonSprite } from '@focus-sash/ui';
import { useState } from 'react';
import type { INotebookMon } from './NotebookMon.interface';

const TYPING_DELAY_MS = 250;
const RESULTS = 20;

/**
 * A Pokémon out of the whole dex, searched on the server as the user types. Mega forms are left
 * out (team preview shows the base form), and so are those `taken` by other slots.
 */
export const SpeciesCombobox = ({
	id,
	label,
	value,
	onChange,
	taken = [],
	invalid = false,
	placeholder = 'Pokémon',
	size = 'default',
}: {
	id?: string;
	label?: string;
	size?: 'sm' | 'default';
	value: INotebookMon | null;
	onChange: (mon: INotebookMon | null) => void;
	taken?: string[];
	invalid?: boolean;
	placeholder?: string;
}) => {
	const [search, setSearch] = useState('');
	const query = useDebounceValue(search.trim(), TYPING_DELAY_MS);
	const { data, isFetching } = useSpecies({ q: query || undefined, page: 1, pageSize: RESULTS });
	const found = (data?.items ?? []).filter((species) => !species.isMega);
	const sprites = new Map<string, string | null>(
		found.map((species) => [species.id, species.spriteId])
	);
	if (value) {
		sprites.set(value.speciesId, value.spriteId);
	}
	const options = [
		...(value && !found.some((species) => species.id === value.speciesId)
			? [{ value: value.speciesId, label: value.name }]
			: []),
		...found.map((species) => ({
			value: species.id,
			label: species.name,
			disabled: species.id !== value?.speciesId && taken.includes(species.id),
		})),
	];

	return (
		<Combobox
			multiline
			contentClassName='w-72'
			id={id}
			aria-label={label}
			size={size}
			options={options}
			value={value?.speciesId}
			onChange={(speciesId) => {
				const species = found.find((candidate) => candidate.id === speciesId);
				onChange(
					species ? { speciesId: species.id, name: species.name, spriteId: species.spriteId } : null
				);
			}}
			onSearchChange={setSearch}
			isLoading={isFetching && !data}
			clearable
			invalid={invalid}
			placeholder={placeholder}
			searchPlaceholder='Search the dex…'
			emptyLabel='No Pokémon by that name'
			renderOption={(option) => {
				const spriteId = sprites.get(option.value);
				return (
					<span className='flex min-w-0 items-center gap-2'>
						{spriteId && <PokemonSprite spriteId={spriteId} name={option.label} size={24} />}
						<span className='break-words'>{option.label}</span>
					</span>
				);
			}}
		/>
	);
};
