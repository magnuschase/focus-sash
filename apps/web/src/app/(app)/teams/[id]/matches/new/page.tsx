import type { Metadata } from 'next';
import { MatchNotebookPage } from '@/components/Notebook/MatchNotebookPage';

export const metadata: Metadata = { title: 'Note a match' };

const NewMatchPage = async ({ params }: { params: Promise<{ id: string }> }) => {
	const { id } = await params;
	return <MatchNotebookPage teamId={id} />;
};

export default NewMatchPage;
