'use client';

import { PLAYER_PLATFORM, TEAM_FIT, type Team } from '@focus-sash/contracts';
import { useAliases, useFormats, useMatches, useTeamOverview } from '@focus-sash/hooks';
import { Button, Card, CardTitle, TeamStrip } from '@focus-sash/ui';
import { FileDown, NotebookPen, Plus, Printer } from 'lucide-react';
import Link from 'next/link';
import { formatGameCount } from '@/lib/formatGameCount';
import { formatPercent } from '@/lib/formatPercent';
import { MATCH_SOURCE_LABEL } from '@/lib/matchSourceLabel';
import { ImportDialog } from '../Showdown/ImportDialog';
import { TeamStatus } from '../Teams/TeamStatus';
import { TeamExportDialog } from './TeamExportDialog';

/** The team workspace header: name, format, the six and the record over every source. */
export const TeamHeader = ({ team }: { team: Team }) => {
	const { data: overview } = useTeamOverview({ teamId: team.id });
	const { data: formats } = useFormats();
	const { data: aliases } = useAliases();
	const format = formats?.find((candidate) => candidate.id === team.formatId);
	const showdownNames = (aliases ?? [])
		.filter((alias) => alias.platform === PLAYER_PLATFORM.Showdown)
		.map((alias) => alias.handle);
	const games = overview?.games;
	// Only the count: the matches themselves are listed with every team's on their own page.
	const { data: outside } = useMatches({
		teamId: team.id,
		fit: [TEAM_FIT.OtherTeam, TEAM_FIT.None],
		page: 1,
		pageSize: 1,
	});

	return (
		<Card className='flex flex-col gap-4'>
			<div className='flex flex-wrap items-start justify-between gap-4'>
				<span className='flex flex-wrap items-center gap-3'>
					<CardTitle>{team.name}</CardTitle>
					{format && (
						<span className='rounded bg-accent-muted px-2 py-0.5 font-mono text-xs text-accent-soft'>
							{format.regulation ? `Reg ${format.regulation}` : format.name}
						</span>
					)}
					<TeamStatus team={team} />
				</span>
				<span className='flex flex-wrap gap-2'>
					<ImportDialog>
						<Button variant='primary' size='sm'>
							<Plus aria-hidden />
							Import replay(s)
						</Button>
					</ImportDialog>
					<Button asChild variant='primary' size='sm'>
						<Link href={`/teams/${team.id}/matches/new`}>
							<NotebookPen aria-hidden />
							Add a note
						</Link>
					</Button>
					<Button asChild variant='outline' size='sm'>
						<Link href={`/teamsheet?teamId=${team.id}`}>
							<Printer aria-hidden />
							Team sheet
						</Link>
					</Button>
					<TeamExportDialog team={team}>
						<Button variant='outline' size='sm'>
							<FileDown aria-hidden />
							Export
						</Button>
					</TeamExportDialog>
				</span>
			</div>
			<TeamStrip
				members={team.members.map((member) => ({
					spriteId: member.species.spriteId,
					name: member.species.name,
				}))}
				size={48}
			/>
			<p className='flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm'>
				<span>{games ? formatGameCount(games.games) : '…'}</span>
				{games && (
					<span>
						<span className='text-success'>{`${games.wins}W`}</span>
						{' / '}
						<span className='text-danger'>{`${games.losses}L`}</span>
					</span>
				)}
				{games && <span>{`${formatPercent(games.winPct)} win rate`}</span>}
				{overview?.sources.map(({ source, games: count }) => (
					<span key={source} className='font-mono text-xs text-muted'>
						{`${count} ${MATCH_SOURCE_LABEL[source]}`}
					</span>
				))}
			</p>
			<p className='flex flex-wrap gap-x-5 gap-y-1 text-xs text-subtle'>
				<span>{`Updated ${new Date(team.updatedAt).toLocaleDateString()}`}</span>
				{overview?.lastPlayedAt && (
					<span>{`Last game ${new Date(overview.lastPlayedAt).toLocaleDateString()}`}</span>
				)}
				{showdownNames.length > 0 && <span>{`Showdown: ${showdownNames.join(', ')}`}</span>}
			</p>
			{outside && outside.total > 0 && (
				<p role='status' className='text-sm text-muted'>
					{`${outside.total} ${outside.total === 1 ? 'match' : 'matches'} filed here ${outside.total === 1 ? 'is' : 'are'} left out: ${outside.total === 1 ? 'its' : 'their'} six in team preview is another one. `}
					<Link href={`/import/unsorted?teamId=${team.id}`} className='text-link hover:underline'>
						Review them
					</Link>
				</p>
			)}
		</Card>
	);
};
