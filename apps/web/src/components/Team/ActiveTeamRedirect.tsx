'use client';

import { useActiveTeam } from '@focus-sash/hooks';
import { Spinner } from '@focus-sash/ui';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { TEAM_SECTIONS } from './teamSections';

/** Opens a section of the active team's workspace (`/team/usage`), or the team list without one. */
export const ActiveTeamRedirect = ({ section }: { section: string | null }) => {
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
		router.replace(`/teams/${activeTeam.id}/${known?.segment ?? 'games'}`);
	}, [activeTeam, isPending, router, section]);

	return <Spinner className='mx-auto size-6' />;
};
