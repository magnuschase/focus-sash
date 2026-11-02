import type { Metadata } from 'next';
import { UserProfile } from '@/components/User/UserProfile';

export const metadata: Metadata = { title: 'Account' };

const UserPage = () => <UserProfile />;

export default UserPage;
