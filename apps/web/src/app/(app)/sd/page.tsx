import type { Metadata } from 'next';
import { ShowdownReplayHub } from '@/components/Showdown/ShowdownReplayHub';

export const metadata: Metadata = { title: 'Showdown Replay Hub' };

const ShowdownReplayHubPage = () => <ShowdownReplayHub />;

export default ShowdownReplayHubPage;
