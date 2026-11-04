import type { PlannedOpponent } from '@focus-sash/contracts';
import { WinRate } from '../Team/WinRate';

/** How the games against an opposing team went: with the same six, and with four of it. */
export const PlannedRecord = ({ games }: { games: PlannedOpponent['games'] }) => {
	const parts = [
		{ label: 'same six', record: games.confirmed },
		{ label: 'close', record: games.possible },
	].filter(({ record }) => record.games > 0);
	if (!parts.length) {
		return <span className='text-subtle'>no games yet</span>;
	}
	return (
		<>
			{parts.map(({ label, record }) => (
				<span key={label} className='inline-flex items-center gap-1.5'>
					<span className='text-subtle'>{label}</span>
					<WinRate value={record.winPct} />
					<span className='font-mono'>{`${record.wins}W–${record.losses}L`}</span>
				</span>
			))}
		</>
	);
};
