import { Button, Spinner, StatusPill } from '@focus-sash/ui';
import { ChevronLeft, ChevronRight, Download, ExternalLink } from 'lucide-react';
import { formatPlayedAt } from '@/lib/formatPlayedAt';

interface ITournamentSearchResult {
	externalId: string;
	name: string;
	url: string;
	startsAt: string;
	/** Not every site says. */
	players?: number;
	/** Set up by hand, so its site does not say the regulation. */
	custom?: boolean;
	tournamentId: string | null;
}

interface ITournamentSearchResultsProps {
	/** The site searched, for when it cannot be reached. */
	site: string;
	/** Nothing is listed before a search, so a list cannot be taken for everything there is. */
	searched: boolean;
	loading: boolean;
	failed: boolean;
	results: { items: ITournamentSearchResult[]; hasMore: boolean } | undefined;
	page: number;
	emptyMessage: string;
	formatDate?: (iso: string) => string;
	onPage: (page: number) => void;
	onImport: (link: string) => void;
}

/** What a search of a site's tournaments found, each one to import in a click. */
export const TournamentSearchResults = ({
	site,
	searched,
	loading,
	failed,
	results,
	page,
	emptyMessage,
	formatDate = formatPlayedAt,
	onPage,
	onImport,
}: ITournamentSearchResultsProps) => (
	<div className='mt-5'>
		{loading && <Spinner className='mx-auto size-6' />}
		{failed && (
			<p className='text-sm text-muted'>{`${site} could not be reached. Try again later.`}</p>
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
					{tournament.custom && <span className='text-xs text-muted'>custom format</span>}
					<span className='text-xs text-muted'>{formatDate(tournament.startsAt)}</span>
					{tournament.players !== undefined && (
						<span className='font-mono text-xs text-muted'>{`${tournament.players} players`}</span>
					)}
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
		{!searched && <p className='py-6 text-center text-sm text-muted'>Search to see tournaments</p>}
		{results && !results.items.length && (
			<p className='py-6 text-center text-sm text-muted'>{emptyMessage}</p>
		)}
		{results && (page > 1 || results.hasMore) && (
			<div className='mt-3 flex justify-end gap-2'>
				<Button
					type='button'
					size='sm'
					variant='ghost'
					disabled={page === 1}
					onClick={() => onPage(page - 1)}
				>
					<ChevronLeft aria-hidden />
					Newer
				</Button>
				<Button
					type='button'
					size='sm'
					variant='ghost'
					disabled={!results.hasMore}
					onClick={() => onPage(page + 1)}
				>
					Older
					<ChevronRight aria-hidden />
				</Button>
			</div>
		)}
	</div>
);
