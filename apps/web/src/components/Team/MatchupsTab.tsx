'use client';

import type { Matchup } from '@focus-sash/contracts';
import { useTeamMatchups } from '@focus-sash/hooks';
import { toId } from '@focus-sash/integrations';
import {
	Card,
	CardDescription,
	CardHeader,
	CardTitle,
	InputFormField,
	Spinner,
} from '@focus-sash/ui';
import { useState } from 'react';
import { formatGameCount } from '@/lib/formatGameCount';
import { formatPercent } from '@/lib/formatPercent';
import { LoadError } from '../AppShell/LoadError';
import { ArchetypeStats } from './ArchetypeStats';
import { ClientPagedTable } from './ClientPagedTable';
import { CustomTeamAnalysis } from './CustomTeamAnalysis';
import { MatchupHighlights } from './MatchupHighlights';
import { useTeamMatchupColumns } from './useTeamMatchupColumns';
import { WinRate } from './WinRate';

/** How the team does against the Pokémon its opponents had, over every source. */
export const MatchupsTab = ({ teamId }: { teamId: string }) => {
	const { data: matchups, isError } = useTeamMatchups({ teamId });
	const columns = useTeamMatchupColumns();
	const [search, setSearch] = useState('');

	if (!matchups) {
		return isError ? <LoadError what='the matchups' /> : <Spinner className='mx-auto size-6' />;
	}
	const record = ({ vs }: Matchup) => `${vs.wins}W–${vs.losses}L`;
	const attendance = ({ brought, vs }: Matchup) => `${brought.games}/${vs.games}`;
	const query = toId(search);
	const shown = query
		? matchups.table.filter(
				(row) => toId(row.mon.name).includes(query) || row.mon.speciesId.includes(query)
			)
		: matchups.table;

	return (
		<div className='flex flex-col gap-6'>
			<Card>
				<CardHeader className='flex-col items-start gap-1'>
					<CardTitle>matchups</CardTitle>
					<CardDescription>
						{`Over ${formatGameCount(matchups.games)}. Win rates count every game a Pokémon was in the opponent team, brought or not; rankings need it seen in at least ${matchups.minEncounters}.`}
					</CardDescription>
				</CardHeader>
				<div className='grid gap-3 sm:grid-cols-2 xl:grid-cols-4'>
					<MatchupHighlights
						label='Best matchups'
						rows={matchups.best}
						value={(row) => <WinRate value={row.vs.winPct} />}
						detail={record}
					/>
					<MatchupHighlights
						label='Worst matchups'
						rows={matchups.worst}
						value={(row) => <WinRate value={row.vs.winPct} />}
						detail={record}
					/>
					<MatchupHighlights
						label='Most brought'
						rows={matchups.highestAttendance}
						value={(row) => <span className='font-mono'>{formatPercent(row.attendancePct)}</span>}
						detail={attendance}
					/>
					<MatchupHighlights
						label='Least brought'
						rows={matchups.lowestAttendance}
						value={(row) => <span className='font-mono'>{formatPercent(row.attendancePct)}</span>}
						detail={attendance}
					/>
				</div>
			</Card>
			<ArchetypeStats teamId={teamId} />
			<CustomTeamAnalysis table={matchups.table} />
			<Card>
				<CardHeader className='justify-between gap-4'>
					<CardTitle>every opponent pokémon</CardTitle>
					<span className='w-full sm:w-64'>
						<InputFormField
							name='opponentPokemonSearch'
							label='Search'
							placeholder='Pokémon name'
							value={search}
							onChange={setSearch}
							error={null}
						/>
					</span>
				</CardHeader>
				<ClientPagedTable
					columns={columns}
					data={shown}
					getRowId={(row) => row.mon.speciesId}
					emptyMessage={query ? 'No opponent Pokémon by that name' : 'No opponents yet'}
				/>
			</Card>
		</div>
	);
};
