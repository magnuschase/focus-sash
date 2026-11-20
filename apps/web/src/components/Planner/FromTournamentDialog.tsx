'use client';

import { getErrorMessage, usePokedataTournaments, useTournamentStandings } from '@focus-sash/hooks';
import {
	Button,
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
	InputFormField,
	Pager,
	Spinner,
} from '@focus-sash/ui';
import { ArrowLeft, Trophy } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { formatDay } from '@/lib/formatDay';
import { toLimitlessTournamentId } from '@/lib/toLimitlessTournamentId';
import { toPokedataTournamentId } from '@/lib/toPokedataTournamentId';
import { MonSprites } from '../Team/MonSprites';

const PAGE_SIZE = 10;
const LATEST = 8;

/**
 * Picks a player of a tournament (one of the latest official ones on Pokedata, or any from its
 * Pokedata or Limitless link): their team sheet starts a new entry of the planner.
 */
export const FromTournamentDialog = ({ teamId }: { teamId: string }) => {
	const [open, setOpen] = useState(false);
	const [link, setLink] = useState('');
	const [externalId, setExternalId] = useState<string | null>(null);
	const [page, setPage] = useState(1);
	const latest = usePokedataTournaments(
		{ page: 1, pageSize: LATEST },
		{ enabled: open && !externalId }
	);
	const standings = useTournamentStandings(externalId, { page, pageSize: PAGE_SIZE });
	const typed = toPokedataTournamentId(link) ?? toLimitlessTournamentId(link);
	const pick = (id: string) => {
		setExternalId(id);
		setPage(1);
	};

	return (
		<Dialog
			open={open}
			onOpenChange={(next) => {
				setOpen(next);
				if (!next) {
					setExternalId(null);
					setLink('');
				}
			}}
		>
			<DialogTrigger asChild>
				<Button variant='outline'>
					<Trophy aria-hidden />
					From a tournament
				</Button>
			</DialogTrigger>
			<DialogContent className='sm:max-w-2xl'>
				<DialogHeader>
					<DialogTitle>Take a team from a tournament</DialogTitle>
					<DialogDescription>
						Pick a player of a tournament: the team sheet they played starts a new entry of the
						planner.
					</DialogDescription>
				</DialogHeader>

				{externalId ? (
					<div className='flex flex-col gap-3'>
						<div className='flex flex-wrap items-center justify-between gap-2'>
							<span className='flex min-w-0 flex-col'>
								<span className='truncate font-heading'>
									{standings.data?.tournament.name ?? '…'}
								</span>
								{standings.data && (
									<span className='text-xs text-muted'>
										{`${formatDay(standings.data.tournament.startsAt)} · ${standings.data.tournament.players} players`}
									</span>
								)}
							</span>
							<Button type='button' size='sm' variant='ghost' onClick={() => setExternalId(null)}>
								<ArrowLeft aria-hidden />
								Another tournament
							</Button>
						</div>
						{standings.isPending && <Spinner className='mx-auto size-6' />}
						{standings.isError && (
							<p className='text-sm text-muted'>{getErrorMessage(standings.error)}</p>
						)}
						<ul className='flex flex-col gap-1.5'>
							{standings.data?.items.map((standing) => (
								<li key={standing.player}>
									<Link
										href={`/teams/${teamId}/planner/new?fromTournament=${externalId}&player=${encodeURIComponent(standing.player)}`}
										onClick={() => setOpen(false)}
										aria-disabled={!standing.team.length}
										className='flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-border/70 px-3 py-2 text-sm hover:border-accent/60 aria-disabled:pointer-events-none aria-disabled:opacity-50'
									>
										<span className='w-10 font-mono text-xs text-muted'>
											{standing.placing ? `#${standing.placing}` : '—'}
										</span>
										<span className='min-w-0 flex-1 truncate'>{standing.name}</span>
										<span className='font-mono text-xs text-muted'>
											{`${standing.record.wins}–${standing.record.losses}${standing.record.ties ? `–${standing.record.ties}` : ''}`}
										</span>
										{standing.team.length ? (
											<MonSprites mons={standing.team.map((member) => member.mon)} size={24} />
										) : (
											<span className='text-xs text-subtle'>no team sheet</span>
										)}
									</Link>
								</li>
							))}
						</ul>
						{standings.data && standings.data.total > PAGE_SIZE && (
							<Pager
								page={standings.data.page}
								pageSize={standings.data.pageSize}
								total={standings.data.total}
								onPageChange={setPage}
							/>
						)}
					</div>
				) : (
					<div className='flex flex-col gap-4'>
						<form
							className='flex items-end gap-2'
							onSubmit={(event) => {
								event.preventDefault();
								if (typed) {
									pick(typed);
								}
							}}
						>
							<span className='flex-1'>
								<InputFormField
									name='plannerTournament'
									label='Tournament'
									placeholder='A link from Pokedata or Limitless'
									value={link}
									onChange={setLink}
									error={link && !typed ? 'Not a Pokedata or Limitless tournament link' : null}
								/>
							</span>
							<Button type='submit' variant='primary' disabled={!typed}>
								Show its players
							</Button>
						</form>
						<div className='flex flex-col gap-1.5'>
							<span className='text-sm text-muted'>Or one of the latest official tournaments:</span>
							{latest.isPending && open && <Spinner className='mx-auto size-6' />}
							{latest.isError && (
								<p className='text-sm text-muted'>
									Pokedata could not be reached. Try again later.
								</p>
							)}
							{latest.data?.items.map((tournament) => (
								<button
									key={tournament.externalId}
									type='button'
									onClick={() => pick(tournament.externalId)}
									className='flex flex-wrap items-center gap-x-3 rounded-lg border border-border/70 px-3 py-2 text-left text-sm hover:border-accent/60'
								>
									<span className='min-w-0 flex-1 truncate'>{tournament.name}</span>
									<span className='text-xs text-muted'>{formatDay(tournament.startsAt)}</span>
								</button>
							))}
						</div>
					</div>
				)}
			</DialogContent>
		</Dialog>
	);
};
