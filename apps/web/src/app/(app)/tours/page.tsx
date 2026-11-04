import type { Metadata } from 'next';
import { TournamentsPage } from '@/components/Tournaments/TournamentsPage';

export const metadata: Metadata = { title: 'Tournaments' };

const ToursPage = () => <TournamentsPage />;

export default ToursPage;
