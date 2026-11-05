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
 * Limitless's latest VGC tournaments of a format, or those named like a search, to import one of
 * them in a click.
 */
export const LimitlessTournamentList = ({ onImport }: { onImport: (link: string) => void }) => {
	const { data: formats = [] } = useFormats();
	const [picked, setPicked] = useState<string | null>(null);
	const formatId = picked ?? pickDefaultFormatId(formats);
	const [page, setPage] = useState(1);
	const [search, setSearch] = useState('');
	const q = useDebounceValue(search.trim(), TYPING_DELAY_MS);
	const { data, isPending, isFetching, isError } = useLimitlessTournaments({
		formatId: formatId || undefined,
		q: q || undefined,
		page,
		pageSize: PAGE_SIZE,
	});

	return (
		<Card>
			<CardHeader className='flex-wrap justify-between gap-4'>
				<span className='flex flex-col gap-1'>
					<CardTitle>on limitless</CardTitle>
					<CardDescription>The latest tournaments of the regulation, newest first.</CardDescription>
				</span>
				<span className='flex flex-wrap items-end gap-3'>
					{isFetching && <Spinner className='mb-3' />}
					<span className='w-full sm:w-64'>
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
					</span>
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
				</span>
			</CardHeader>
			{isPending && formatId && <Spinner className='mx-auto size-6' />}
			{isError && (
				<p className='text-sm text-muted'>Limitless could not be reached. Try again later.</p>
			)}
			<ul className='flex flex-col gap-1.5'>
				{data?.items.map((tournament) => (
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
			{data && !data.items.length && (
				<p className='py-6 text-center text-sm text-muted'>
					{q
						? 'No recent tournament of this regulation by that name.'
						: 'No tournaments of this regulation.'}
				</p>
			)}
			{data && (page > 1 || data.hasMore) && (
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
						disabled={!data.hasMore}
						onClick={() => setPage(page + 1)}
					>
						Older
						<ChevronRight aria-hidden />
					</Button>
				</div>
			)}
		</Card>
	);
};
