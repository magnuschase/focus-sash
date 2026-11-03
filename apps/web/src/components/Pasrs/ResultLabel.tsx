import type { PasrsReport } from '@focus-sash/contracts';
import { StatusPill } from '@focus-sash/ui';

type Result = PasrsReport['gameByGame'][number]['result'];

export const ResultLabel = ({ result }: { result: Result }) =>
	result ? (
		<StatusPill tone={result === 'WIN' ? 'success' : 'danger'}>
			{result === 'WIN' ? 'win' : 'loss'}
		</StatusPill>
	) : (
		<span className='text-muted'>—</span>
	);
