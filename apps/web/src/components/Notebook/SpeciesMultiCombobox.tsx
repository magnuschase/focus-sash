'use client';

import { useDebounceValue, useSpecies } from '@focus-sash/hooks';
import { MultiCombobox, PokemonSprite } from '@focus-sash/ui';
import { useState } from 'react';
import type { INotebookMon } from './NotebookMon.interface';

const TYPING_DELAY_MS = 250;
const RESULTS = 20;

const MonName = ({ mon, size }: { mon: INotebookMon; size: number }) =>
	mon.spriteId ? (
		<PokemonSprite spriteId={mon.spriteId} name={mon.name} size={size} />
	) : (
		<span className='truncate'>{mon.name}</span>
	);

/**
 * Several Pokémon out of the whole dex, searched on the server as the user types. Mega forms are
 * left out unless asked for (team preview shows the base form), and those `taken` elsewhere can't
 * be picked. The box shows one picked Pokémon with its name and several as sprites, or each with
 * its name.
 */
export const SpeciesMultiCombobox = ({
	id,
	label,
	value,
	onChange,
	max = 6,
	taken = [],
	nameEach = false,
	withMegas = false,
	placeholder = 'Pokémon',
}: {
	id?: string;
	/** For a box without a visible label. */
	label?: string;
	value: INotebookMon[];
	onChange: (mons: INotebookMon[]) => void;
	max?: number;
	taken?: string[];
	/** Every picked Pokémon with its name in the box, for a wide one. */
	nameEach?: boolean;
	/** Offers Mega forms too, e.g. for an archetype that needs Mega Gengar itself. */
	withMegas?: boolean;
	placeholder?: string;
}) => {
	const [search, setSearch] = useState('');
	const query = useDebounceValue(search.trim(), TYPING_DELAY_MS);
	const { data, isFetching } = useSpecies({ q: query || undefined, page: 1, pageSize: RESULTS });
	const found = (data?.items ?? [])
		.filter((species) => withMegas || !species.isMega)
		.map((species) => ({ speciesId: species.id, name: species.name, spriteId: species.spriteId }));
	const known = new Map([...value, ...found].map((mon) => [mon.speciesId, mon]));
	const picked = new Set(value.map((mon) => mon.speciesId));
	// Before a search, the picked ones come first so they can be taken off again.
	const shown = query ? found : [...value, ...found.filter((mon) => !picked.has(mon.speciesId))];

	return (
		<MultiCombobox
			id={id}
			aria-label={label}
			contentClassName='w-72'
			options={shown.map((mon) => ({
				value: mon.speciesId,
				label: mon.name,
				disabled: !picked.has(mon.speciesId) && taken.includes(mon.speciesId),
			}))}
			value={value.map((mon) => mon.speciesId)}
			onChange={(speciesIds) =>
				onChange(
					speciesIds.map((speciesId) => known.get(speciesId)).filter((mon) => mon !== undefined)
				)
			}
			max={max}
			onSearchChange={setSearch}
			isLoading={isFetching && !data}
			placeholder={placeholder}
			searchPlaceholder='Search the dex…'
			emptyLabel='No Pokémon by that name'
			renderOption={(option) => {
				const mon = known.get(option.value);
				return (
					<span className='flex min-w-0 items-center gap-2'>
						{mon?.spriteId && (
							<PokemonSprite spriteId={mon.spriteId} name={option.label} size={24} />
						)}
						<span className='break-words'>{option.label}</span>
					</span>
				);
			}}
			renderValue={() => {
				const [only] = value;
				if (nameEach) {
					return value.map((mon) => (
						<span key={mon.speciesId} className='flex shrink-0 items-center gap-1 pr-2'>
							{mon.spriteId && <PokemonSprite spriteId={mon.spriteId} name={mon.name} size={24} />}
							{mon.name}
						</span>
					));
				}
				if (only && value.length === 1) {
					return (
						<>
							{only.spriteId && (
								<PokemonSprite spriteId={only.spriteId} name={only.name} size={24} />
							)}
							<span className='truncate'>{only.name}</span>
						</>
					);
				}
				return value.map((mon) => <MonName key={mon.speciesId} mon={mon} size={24} />);
			}}
		/>
	);
};
