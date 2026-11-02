import type { Metadata } from 'next';
import { ComingSoon } from '@/components/ComingSoon/ComingSoon';

export const metadata: Metadata = { title: 'Showdown Replay Hub' };

const ShowdownReplayHubPage = () => (
	<ComingSoon
		title='Showdown Replay Hub'
		stage={2}
		description='Import replays by URL or by Showdown username; games are parsed in the background (RabbitMQ worker) and grouped into Bo3 sets.'
	/>
);

export default ShowdownReplayHubPage;
