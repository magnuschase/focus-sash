import type { Team } from '@focus-sash/contracts';
import { StatusPill } from '@focus-sash/ui';

export const TeamStatus = ({ team }: { team: Pick<Team, 'isActive' | 'archivedAt'> }) => {
	if (team.archivedAt) {
		return <StatusPill tone='muted'>archived</StatusPill>;
	}
	if (team.isActive) {
		return <StatusPill tone='accent'>active</StatusPill>;
	}
	return null;
};
