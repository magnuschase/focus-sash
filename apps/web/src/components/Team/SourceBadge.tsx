import type { MatchSource } from '@focus-sash/contracts';
import { MATCH_SOURCE_LABEL } from '@/lib/matchSourceLabel';

export const SourceBadge = ({ source }: { source: MatchSource }) => (
	<span className='rounded bg-surface-raised px-1.5 py-0.5 font-mono text-[0.65rem] tracking-wider text-muted uppercase'>
		{MATCH_SOURCE_LABEL[source]}
	</span>
);
