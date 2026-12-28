'use client';

import { AUTH_ERROR_CODE, useSendConfirmationEmail } from '@focus-sash/hooks';
import { Button } from '@focus-sash/ui';
import Link from 'next/link';
import { AuthCard } from './AuthCard';
import { BackToSignInLink } from './BackToSignInLink';
import { EmailForm } from './EmailForm';

/** `error` is the code the link came back with, null when it confirmed the address. */
export const ConfirmEmailResult = ({ error }: { error: string | null }) => {
	const send = useSendConfirmationEmail();

	if (error === null) {
		return (
			<AuthCard title='e-mail confirmed'>
				<p className='mb-8 text-sm text-muted'>Your account is ready. Sign in to start.</p>
				<Button asChild variant='primary' size='lg' className='w-full'>
					<Link href='/login'>Sign in</Link>
				</Button>
			</AuthCard>
		);
	}

	if (send.isSuccess) {
		return (
			<AuthCard title='check your inbox'>
				<p role='status' className='mt-3 text-sm leading-relaxed'>
					If <strong className='break-all font-medium'>{send.variables}</strong> has an account
					waiting to be confirmed, a new link is on its way to it.
				</p>
				<BackToSignInLink />
			</AuthCard>
		);
	}

	return (
		<AuthCard
			title={error === AUTH_ERROR_CODE.TokenExpired ? 'link expired' : 'link does not work'}
		>
			<p className='mb-8 text-sm text-muted'>
				{error === AUTH_ERROR_CODE.TokenExpired
					? 'Confirmation links work for 24 hours. Get a new one here.'
					: 'The link may be incomplete, or its account no longer exists. Get a new one here, or sign up again.'}
			</p>
			<EmailForm
				submitLabel='Send a new link'
				isPending={send.isPending}
				onSubmit={(email) => send.mutate(email)}
			/>
			<BackToSignInLink />
		</AuthCard>
	);
};
