import type { Metadata } from 'next';
import { MatchNotebookPage } from '@/components/Notebook/MatchNotebookPage';

export const metadata: Metadata = { title: 'Edit match' };

const EditMatchPage = async ({ params }: { params: Promise<{ id: string; matchId: string }> }) => {
	const { id, matchId } = await params;
	return <MatchNotebookPage teamId={id} matchId={matchId} />;
};

export default EditMatchPage;
