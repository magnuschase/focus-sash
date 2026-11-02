import type { Metadata } from 'next';
import { AdminUsersTable } from '@/components/Admin/AdminUsersTable';

export const metadata: Metadata = { title: 'Admin' };

const AdminPage = () => <AdminUsersTable />;

export default AdminPage;
