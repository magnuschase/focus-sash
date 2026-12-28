import type { Metadata } from 'next';
import { ForgotPasswordForm } from '@/components/Auth/ForgotPasswordForm';

export const metadata: Metadata = { title: 'Forgot password' };

const ForgotPasswordPage = () => <ForgotPasswordForm />;

export default ForgotPasswordPage;
