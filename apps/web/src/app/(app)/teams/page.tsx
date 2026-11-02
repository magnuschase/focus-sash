import type { Metadata } from 'next';
import { ImportTeamForm } from '@/components/Teams/ImportTeamForm';
import { TeamsTable } from '@/components/Teams/TeamsTable';

export const metadata: Metadata = { title: 'Teams' };

const TeamsPage = () => (
	<div className='flex flex-col gap-8'>
		<ImportTeamForm />
		<TeamsTable />
	</div>
);

export default TeamsPage;
