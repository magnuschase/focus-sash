'use client';

import { useDebounceValue, usePokedataTournaments } from '@focus-sash/hooks';
import {
	Card,
	CardDescription,
	CardHeader,
	CardTitle,
	InputFormField,
	Spinner,
} from '@focus-sash/ui';
import { useState } from 'react';
import { formatDay } from '@/lib/formatDay';
import { TournamentSearchResults } from './TournamentSearchResults';

const PAGE_SIZE = 10;
const TYPING_DELAY_MS = 300;

/** Pokedata's official VGC tournaments named like a search, to import one of them in a click. */
export const PokedataTournamentList = ({ onImport }: { onImport: (link: string) => void }) => {
	const [page, setPage] = useState(1);
	const [search, setSearch] = useState('');
	const q = useDebounceValue(search.trim(), TYPING_DELAY_MS);
	const { data, isPending, isFetching, isError } = usePokedataTournaments(
		{ q: q || undefined, page, pageSize: PAGE_SIZE },
		{ enabled: Boolean(q) }
	);
	// The last results stay around as placeholder data after the search is cleared.
	const results = q ? data : undefined;

	return (
		<Card>
			<CardHeader className='justify-between'>
				<span className='flex flex-col gap-1'>
					<CardTitle>on pokedata</CardTitle>
					<CardDescription>
						Search official Regionals, Internationals and Worlds by name, newest first.
					</CardDescription>
				</span>
				{isFetching && <Spinner />}
			</CardHeader>
			<InputFormField
				name='pokedataSearch'
				label='Search'
				placeholder='City or event'
				value={search}
				onChange={(value) => {
					setSearch(value);
					setPage(1);
				}}
				error={null}
			/>
			<TournamentSearchResults
				site='Pokedata'
				searched={Boolean(q)}
				loading={isPending && Boolean(q)}
				failed={isError}
				results={results}
				page={page}
				emptyMessage='No official tournament by that name.'
				formatDate={formatDay}
				onPage={setPage}
				onImport={onImport}
			/>
		</Card>
	);
};
