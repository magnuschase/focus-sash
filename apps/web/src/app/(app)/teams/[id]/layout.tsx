import type { ReactNode } from 'react';
import { TeamWorkspace } from '@/components/Team/TeamWorkspace';

const TeamLayout = async ({
	children,
	params,
}: {
	children: ReactNode;
	params: Promise<{ id: string }>;
}) => {
	const { id } = await params;
	return <TeamWorkspace teamId={id}>{children}</TeamWorkspace>;
};

export default TeamLayout;
