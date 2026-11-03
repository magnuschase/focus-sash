'use client';

import { useActiveTeam, usePasrsReport, useTeams } from '@focus-sash/hooks';
import {
	Card,
	CardDescription,
	CardHeader,
	CardTitle,
	DataTable,
	SelectFormField,
	Spinner,
} from '@focus-sash/ui';
import Link from 'next/link';
import { useState } from 'react';
import { ClientPagedTable } from '../Team/ClientPagedTable';
import { PasrsMatchupsCard } from './PasrsMatchupsCard';
import { PasrsMovesCard } from './PasrsMovesCard';
import { PasrsOverallCard } from './PasrsOverallCard';
import { useGameColumns } from './useGameColumns';
import { useLeadPairColumns } from './useLeadPairColumns';
import { useSetColumns } from './useSetColumns';
import { useUsageColumns } from './useUsageColumns';

const SELECTABLE_TEAMS = { page: 1, pageSize: 50, includeArchived: true } as const;

/** The PASRS spreadsheet report for one of the user's teams (the active one by default). */
export const PasrsReportView = () => {
	const { data: teams } = useTeams(SELECTABLE_TEAMS);
	const { data: activeTeam } = useActiveTeam();
	const [pickedTeamId, setPickedTeamId] = useState<string | null>(null);
	const teamId = pickedTeamId ?? activeTeam?.id ?? teams?.items[0]?.id ?? null;
	const { data: report, isPending, isError } = usePasrsReport(teamId);
	const usageColumns = useUsageColumns();
	const leadPairColumns = useLeadPairColumns();
	const setColumns = useSetColumns();
	const gameColumns = useGameColumns();

	const teamOptions = (teams?.items ?? []).map((team) => ({ value: team.id, label: team.name }));
	const ledPairs = report?.leadCombos.filter((row) => row.led > 0) ?? [];

	const content = () => {
		if (teams && !teams.items.length) {
			return (
				<p className='text-sm text-muted'>
					<Link href='/teams' className='text-link hover:underline'>
						Import a team
					</Link>{' '}
					and its replays first.
				</p>
			);
		}
		if (isError) {
			return <p className='text-sm text-muted'>The report could not be loaded.</p>;
		}
		if (isPending || !report) {
			return <Spinner className='mx-auto size-6' />;
		}
		if (!report.replayCount) {
			return (
				<p className='text-sm text-muted'>
					No Showdown games for this team yet.{' '}
					<Link href='/sd' className='text-link hover:underline'>
						Import its replays
					</Link>{' '}
					and the report fills in.
				</p>
			);
		}
		return null;
	};
	const notice = content();

	return (
		<div className='flex flex-col gap-8'>
			<Card>
				<CardHeader className='flex-col items-start gap-1'>
					<CardTitle>pasrs report</CardTitle>
					<CardDescription>
						The PASRS spreadsheet, computed from the team&apos;s imported Showdown games
						{report?.replayCount ? ` (${report.replayCount.toLocaleString('en-US')})` : ''}. It
						updates when an import finishes.{' '}
						<Link href='/sd' className='text-link hover:underline'>
							Import replays
						</Link>
					</CardDescription>
				</CardHeader>
				<div className='flex flex-col gap-5'>
					<div className='max-w-sm'>
						<SelectFormField
							name='teamId'
							label='Team'
							placeholder='Pick a team'
							options={teamOptions}
							value={teamId ?? undefined}
							onChange={setPickedTeamId}
							error={null}
						/>
					</div>
					{notice}
				</div>
			</Card>

			{!notice && report && (
				<>
					<PasrsOverallCard overall={report.overall} />
					<Card>
						<CardHeader className='flex-col items-start gap-1'>
							<CardTitle>team usage</CardTitle>
							<CardDescription>
								How often each of the six was brought, led and mega evolved, and the win rate when
								it was.
							</CardDescription>
						</CardHeader>
						<DataTable
							columns={usageColumns}
							data={report.usage}
							getRowId={(row) => row.mon.name}
							emptyMessage='The team has no paste to read its six from'
						/>
					</Card>
					<Card>
						<CardHeader>
							<CardTitle>lead pairs</CardTitle>
						</CardHeader>
						<DataTable
							columns={leadPairColumns}
							data={ledPairs}
							getRowId={(row) => row.mons.map((mon) => mon.name).join('+')}
							emptyMessage='No leads from the six yet'
						/>
					</Card>
					<PasrsMatchupsCard matchups={report.matchups} />
					<PasrsMovesCard moves={report.moves} />
					<Card>
						<CardHeader>
							<CardTitle>match by match</CardTitle>
						</CardHeader>
						<ClientPagedTable
							columns={setColumns}
							data={report.matchByMatch}
							getRowId={(row) => row.replays.join(' ')}
							emptyMessage='No Bo3 sets yet'
						/>
					</Card>
					<Card>
						<CardHeader>
							<CardTitle>game by game</CardTitle>
						</CardHeader>
						<ClientPagedTable
							columns={gameColumns}
							data={report.gameByGame}
							getRowId={(row) => row.url}
						/>
					</Card>
				</>
			)}
		</div>
	);
};
