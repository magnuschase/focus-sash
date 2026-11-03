import type { PasrsRecord, PasrsReport } from '@focus-sash/contracts';
import { Card, CardHeader, CardTitle, MonoLabel } from '@focus-sash/ui';
import { formatPercent } from '@/lib/formatPercent';

const Stat = ({ label, value, detail }: { label: string; value: string; detail?: string }) => (
	<div className='flex flex-col gap-1 rounded-lg bg-surface-raised px-4 py-3'>
		<MonoLabel>{label}</MonoLabel>
		<span className='font-heading text-2xl'>{value}</span>
		{detail && <span className='text-xs text-muted'>{detail}</span>}
	</div>
);

const sheetDetail = ({ games, wins }: PasrsRecord) =>
	`${wins} of ${games} game${games === 1 ? '' : 's'} won`;

export const PasrsOverallCard = ({ overall }: { overall: PasrsReport['overall'] }) => (
	<Card>
		<CardHeader>
			<CardTitle>overall</CardTitle>
		</CardHeader>
		<div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-4'>
			<Stat
				label='Record'
				value={`${overall.wins}–${overall.losses}`}
				detail={`${overall.played} games`}
			/>
			<Stat label='Win rate' value={formatPercent(overall.winPct)} />
			<Stat
				label='Open team sheets'
				value={formatPercent(overall.openTeamSheets.winPct)}
				detail={sheetDetail(overall.openTeamSheets)}
			/>
			<Stat
				label='Closed team sheets'
				value={formatPercent(overall.closedTeamSheets.winPct)}
				detail={sheetDetail(overall.closedTeamSheets)}
			/>
		</div>
	</Card>
);
