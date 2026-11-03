'use client';

import { useActiveTeam } from '@focus-sash/hooks';
import { Spinner } from '@focus-sash/ui';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { TEAM_SECTIONS } from './teamSections';

/**
 * Opens a section of the active team's workspace (`/team/usage`, `/team/matches/new`), or the team
 * list without one.
 */
export const ActiveTeamRedirect = ({ section, rest }: { section: string | null; rest: string }) => {
	const router = useRouter();
	const { data: activeTeam, isPending } = useActiveTeam();

	useEffect(() => {
		if (isPending) {
			return;
		}
		if (!activeTeam) {
			router.replace('/teams');
			return;
		}
		const known = TEAM_SECTIONS.find((candidate) => candidate.segment === section);
		// The rest of the path only within a section it belongs to.
		const path = known ? [known.segment, rest].filter(Boolean).join('/') : 'games';
		router.replace(`/teams/${activeTeam.id}/${path}`);
	}, [activeTeam, isPending, rest, router, section]);

	return <Spinner className='mx-auto size-6' />;
};
