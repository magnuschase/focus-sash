import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ClearOfflineData } from '@/components/Auth/ClearOfflineData';
import { LoginForm } from '@/components/Auth/LoginForm';

export const metadata: Metadata = { title: 'Sign in' };

const LoginPage = () => (
	<>
		<ClearOfflineData />
		<Suspense>
			<LoginForm />
		</Suspense>
	</>
);

export default LoginPage;
