import type { Metadata } from 'next';
import { PasrsReportView } from '@/components/Pasrs/PasrsReportView';

export const metadata: Metadata = { title: 'PASRS Report' };

const PasrsReportPage = () => <PasrsReportView />;

export default PasrsReportPage;
