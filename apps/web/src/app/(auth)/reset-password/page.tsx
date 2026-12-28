import type { Metadata } from 'next';
import { ResetPasswordForm } from '@/components/Auth/ResetPasswordForm';

export const metadata: Metadata = {
	title: 'Choose a new password',
	// The address holds the link's token.
	referrer: 'no-referrer',
};

interface IResetPasswordPageProps {
	searchParams: Promise<{ token?: string | string[] }>;
}

/** Where the link of a password reset e-mail ends up; without a `token` when it did not work. */
const ResetPasswordPage = async ({ searchParams }: IResetPasswordPageProps) => {
	const { token } = await searchParams;
	return <ResetPasswordForm token={typeof token === 'string' ? token : null} />;
};

export default ResetPasswordPage;
