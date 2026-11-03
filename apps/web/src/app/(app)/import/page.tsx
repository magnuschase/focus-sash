import type { Metadata } from 'next';
import { ShowdownReplayHub } from '@/components/Showdown/ShowdownReplayHub';

export const metadata: Metadata = { title: 'Import' };

const ImportPage = () => <ShowdownReplayHub />;

export default ImportPage;
