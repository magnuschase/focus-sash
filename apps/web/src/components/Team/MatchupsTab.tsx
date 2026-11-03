'use client';

import type { Matchup } from '@focus-sash/contracts';
import { useTeamMatchups } from '@focus-sash/hooks';
import { Card, CardDescription, CardHeader, CardTitle, Spinner } from '@focus-sash/ui';
import { formatPercent } from '@/lib/formatPercent';
import { ClientPagedTable } from './ClientPagedTable';
import { CustomTeamAnalysis } from './CustomTeamAnalysis';
import { MatchupHighlights } from './MatchupHighlights';
import { useTeamMatchupColumns } from './useTeamMatchupColumns';
import { WinRate } from './WinRate';

/** How the team does against the Pokémon its opponents had, over every source. */
export const MatchupsTab = ({ teamId }: { teamId: string }) => {
	const { data: matchups, isPending } = useTeamMatchups({ teamId });
	const columns = useTeamMatchupColumns();

	if (isPending || !matchups) {
		return <Spinner className='mx-auto size-6' />;
	}
	const record = ({ vs }: Matchup) => `${vs.wins}W–${vs.losses}L`;
	const attendance = ({ brought, vs }: Matchup) => `${brought.games}/${vs.games}`;

	return (
		<div className='flex flex-col gap-6'>
			<Card>
				<CardHeader className='flex-col items-start gap-1'>
					<CardTitle>matchups</CardTitle>
					<CardDescription>
						{`Over ${matchups.games} games. Win rates count every game a Pokémon was in the opponent's six, brought or not; rankings need it seen in at least ${matchups.minEncounters}.`}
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
			<CustomTeamAnalysis table={matchups.table} />
			<Card>
				<CardHeader>
					<CardTitle>every opponent pokémon</CardTitle>
				</CardHeader>
				<ClientPagedTable
					columns={columns}
					data={matchups.table}
					getRowId={(row) => row.mon.speciesId}
					emptyMessage='No opponents yet'
				/>
			</Card>
		</div>
	);
};
