import { redirect } from 'next/navigation';

/** A team opens on its games. */
const TeamPage = async ({ params }: { params: Promise<{ id: string }> }) => {
	const { id } = await params;
	redirect(`/teams/${id}/games`);
};

export default TeamPage;
