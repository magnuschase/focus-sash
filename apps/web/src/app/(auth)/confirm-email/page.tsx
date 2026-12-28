import type { Metadata } from 'next';
import { ConfirmEmailResult } from '@/components/Auth/ConfirmEmailResult';

export const metadata: Metadata = { title: 'Confirm your e-mail' };

interface IConfirmEmailPageProps {
	searchParams: Promise<{ error?: string | string[] }>;
}

/** Where the link of a confirmation e-mail ends up, with an `error` code when it did not work. */
const ConfirmEmailPage = async ({ searchParams }: IConfirmEmailPageProps) => {
	const { error } = await searchParams;
	return <ConfirmEmailResult error={error === undefined ? null : String(error)} />;
};

export default ConfirmEmailPage;
