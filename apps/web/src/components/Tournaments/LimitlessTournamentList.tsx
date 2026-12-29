'use client';

import { useDebounceValue, useFormats, useLimitlessTournaments } from '@focus-sash/hooks';
import {
	Card,
	CardDescription,
	CardHeader,
	CardTitle,
	InputFormField,
	SelectFormField,
	Spinner,
} from '@focus-sash/ui';
import { useState } from 'react';
import { pickDefaultFormatId, toFormatOptions } from '@/lib/formats';
import { TournamentSearchResults } from './TournamentSearchResults';

const PAGE_SIZE = 10;
const TYPING_DELAY_MS = 300;

/**
 * Limitless's VGC tournaments of a format, and custom ones that may be of it, named like a search, to
 * import one of them in a click.
 * Nothing is listed before a search, so the list cannot be taken for everything there is.
 */
export const LimitlessTournamentList = ({ onImport }: { onImport: (link: string) => void }) => {
	const { data: formats = [] } = useFormats();
	const [picked, setPicked] = useState<string | null>(null);
	const formatId = picked ?? pickDefaultFormatId(formats);
	const [page, setPage] = useState(1);
	const [search, setSearch] = useState('');
	const q = useDebounceValue(search.trim(), TYPING_DELAY_MS);
	const { data, isPending, isFetching, isError } = useLimitlessTournaments({
		formatId: (q && formatId) || undefined,
		q: q || undefined,
		page,
		pageSize: PAGE_SIZE,
	});
	// The last results stay around as placeholder data after the search is cleared.
	const results = q ? data : undefined;

	return (
		<Card>
			<CardHeader className='justify-between'>
				<span className='flex flex-col gap-1'>
					<CardTitle>on limitless</CardTitle>
					<CardDescription>
						Search recent tournaments of the regulation by name, newest first. Custom ones are
						listed too: Limitless does not say their regulation, so your rounds take your
						team&apos;s.
					</CardDescription>
				</span>
				{isFetching && <Spinner />}
			</CardHeader>
			<div className='grid items-end gap-3 sm:grid-cols-2'>
				<InputFormField
					name='limitlessSearch'
					label='Search'
					placeholder='Tournament name'
					value={search}
					onChange={(value) => {
						setSearch(value);
						setPage(1);
					}}
					error={null}
				/>
				<SelectFormField
					name='limitlessFormat'
					label='Regulation'
					options={toFormatOptions(formats)}
					value={formatId}
					onChange={(value) => {
						setPicked(value);
						setPage(1);
					}}
					error={null}
				/>
			</div>
			<TournamentSearchResults
				site='Limitless'
				searched={Boolean(q)}
				loading={isPending && Boolean(q && formatId)}
				failed={isError}
				results={results}
				page={page}
				emptyMessage='No recent tournament of this regulation by that name.'
				onPage={setPage}
				onImport={onImport}
			/>
		</Card>
	);
};
