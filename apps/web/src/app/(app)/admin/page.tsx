import type { Metadata } from 'next';
import { AdminUsersTable } from '@/components/Admin/AdminUsersTable';
import { DexSyncCard } from '@/components/Admin/DexSyncCard';

export const metadata: Metadata = { title: 'Admin' };

const AdminPage = () => (
	<div className='flex flex-col gap-8'>
		<AdminUsersTable />
		<DexSyncCard />
	</div>
);

export default AdminPage;
