'use client';

import { useSpeciesDetail } from '@focus-sash/hooks';
import { Combobox } from '@focus-sash/ui';

/** One of the abilities the Pokémon can have, from the dex; the value is its name. */
export const AbilityCombobox = ({
	speciesId,
	value,
	onChange,
	label,
}: {
	/** Null until the slot has a Pokémon. */
	speciesId: string | null;
	value: string;
	onChange: (name: string) => void;
	label: string;
}) => {
	const { data: species, isFetching } = useSpeciesDetail(speciesId);
	const abilities = species?.abilities ?? [];
	// An ability from a paste the dex does not list for it stays, so it is not lost.
	const options = [...(value && !abilities.includes(value) ? [value] : []), ...abilities].map(
		(name) => ({ value: name, label: name })
	);

	return (
		<Combobox
			multiline
			contentClassName='w-72'
			aria-label={label}
			options={options}
			value={value || undefined}
			onChange={(name) => onChange(name ?? '')}
			isLoading={isFetching && !species}
			disabled={!speciesId}
			clearable
			searchable={options.length > 4}
			size='sm'
			placeholder='—'
			emptyLabel='No ability by that name'
		/>
	);
};
