import type { Metadata } from 'next';
import { ArchetypesPage } from '@/components/Archetypes/ArchetypesPage';

export const metadata: Metadata = { title: 'Archetypes' };

const Archetypes = () => <ArchetypesPage />;

export default Archetypes;
