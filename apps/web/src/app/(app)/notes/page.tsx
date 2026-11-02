import type { Metadata } from 'next';
import { ComingSoon } from '@/components/ComingSoon/ComingSoon';

export const metadata: Metadata = { title: 'Match Notebook' };

const MatchNotebookPage = () => (
	<ComingSoon
		title='Match Notebook'
		stage={3}
		description='Manual notes for Pokémon Champions: the opposing six, picks and leads per game, mega evolutions and free-form notes with change history.'
	/>
);

export default MatchNotebookPage;
