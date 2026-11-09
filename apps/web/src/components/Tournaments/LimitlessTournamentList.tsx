'use client';

import { useDebounceValue, useFormats, useLimitlessTournaments } from '@focus-sash/hooks';
import {
	Button,
	Card,
	CardDescription,
	CardHeader,
	CardTitle,
	InputFormField,
	SelectFormField,
	Spinner,
	StatusPill,
} from '@focus-sash/ui';
import { ChevronLeft, ChevronRight, Download, ExternalLink } from 'lucide-react';
import { useState } from 'react';
import { formatPlayedAt } from '@/lib/formatPlayedAt';
import { pickDefaultFormatId, toFormatOptions } from '@/lib/formats';

const PAGE_SIZE = 10;
const TYPING_DELAY_MS = 300;

/**
 * Limitless's VGC tournaments of a format named like a search, to import one of them in a click.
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
						Search recent tournaments of the regulation by name, newest first.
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
			<div className='mt-5'>
				{isPending && q && formatId && <Spinner className='mx-auto size-6' />}
				{isError && (
					<p className='text-sm text-muted'>Limitless could not be reached. Try again later.</p>
				)}
				<ul className='flex flex-col gap-1.5'>
					{results?.items.map((tournament) => (
						<li
							key={tournament.externalId}
							className='flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border border-border/70 px-3 py-2 text-sm'
						>
							<span className='min-w-0 flex-1'>
								<a
									href={tournament.url}
									target='_blank'
									rel='noreferrer'
									className='inline-flex items-center gap-1.5 hover:underline'
								>
									{tournament.name}
									<ExternalLink aria-hidden className='size-3 text-muted' />
								</a>
							</span>
							<span className='text-xs text-muted'>{formatPlayedAt(tournament.startsAt)}</span>
							<span className='font-mono text-xs text-muted'>{`${tournament.players} players`}</span>
							{tournament.tournamentId ? (
								<StatusPill tone='success'>imported</StatusPill>
							) : (
								<Button
									type='button'
									size='sm'
									variant='outline'
									onClick={() => onImport(tournament.url)}
								>
									<Download aria-hidden />
									Import
								</Button>
							)}
						</li>
					))}
				</ul>
				{!q && <p className='py-6 text-center text-sm text-muted'>Search to see tournaments</p>}
				{results && !results.items.length && (
					<p className='py-6 text-center text-sm text-muted'>
						No recent tournament of this regulation by that name.
					</p>
				)}
				{results && (page > 1 || results.hasMore) && (
					<div className='mt-3 flex justify-end gap-2'>
						<Button
							type='button'
							size='sm'
							variant='ghost'
							disabled={page === 1}
							onClick={() => setPage(page - 1)}
						>
							<ChevronLeft aria-hidden />
							Newer
						</Button>
						<Button
							type='button'
							size='sm'
							variant='ghost'
							disabled={!results.hasMore}
							onClick={() => setPage(page + 1)}
						>
							Older
							<ChevronRight aria-hidden />
						</Button>
					</div>
				)}
			</div>
		</Card>
	);
};
