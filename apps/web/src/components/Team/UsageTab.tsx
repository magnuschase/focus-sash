'use client';

import { useTeamUsage } from '@focus-sash/hooks';
import { Card, CardDescription, CardHeader, CardTitle, DataTable, Spinner } from '@focus-sash/ui';
import { formatGameCount } from '@/lib/formatGameCount';
import { LoadError } from '../AppShell/LoadError';
import { LeadPairList } from './LeadPairList';
import { useMemberUsageColumns } from './useMemberUsageColumns';

/** Usage of the six and the lead pairs, over every game with picks. */
export const UsageTab = ({ teamId }: { teamId: string }) => {
	const { data: usage, isError } = useTeamUsage({ teamId });
	const columns = useMemberUsageColumns();

	if (!usage) {
		return isError ? <LoadError what='the usage' /> : <Spinner className='mx-auto size-6' />;
	}

	return (
		<div className='flex flex-col gap-6'>
			<Card>
				<CardHeader className='flex-col items-start gap-1'>
					<CardTitle>team usage</CardTitle>
					<CardDescription>
						{`Over ${formatGameCount(usage.games)} with picks, from every source: how often each Pokémon was brought, led and mega evolved, and the win rate when it was.`}
					</CardDescription>
				</CardHeader>
				<DataTable
					columns={columns}
					data={usage.members}
					getRowId={(row) => row.mon.speciesId}
					emptyMessage='The team has no members'
				/>
			</Card>
			<div className='grid gap-6 lg:grid-cols-2'>
				<LeadPairList
					title='most played leads'
					description='Lead pairs by games played.'
					pairs={usage.leadPairs.mostCommon}
				/>
				<LeadPairList
					title='best leads'
					description='By win rate, counting how many games back it: one lucky game does not top a long record.'
					pairs={usage.leadPairs.best}
				/>
			</div>
		</div>
	);
};
