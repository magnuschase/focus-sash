'use client';

import { useRequestPasswordReset } from '@focus-sash/hooks';
import { AuthCard } from './AuthCard';
import { BackToSignInLink } from './BackToSignInLink';
import { EmailForm } from './EmailForm';

/** Says the same for every address, so nobody can find out which ones have an account. */
export const ForgotPasswordForm = () => {
	const request = useRequestPasswordReset();

	if (request.isSuccess) {
		return (
			<AuthCard title='check your inbox'>
				<div role='status' className='mt-3 flex flex-col gap-3 text-sm leading-relaxed'>
					<p>
						If <strong className='break-all font-medium'>{request.variables}</strong> has an
						account, a link to choose a new password is on its way to it.
					</p>
					<p className='text-muted'>
						The link works once, for an hour. If it does not arrive within a few minutes, look in
						your spam folder before asking for another: an address gets at most 3 an hour.
					</p>
				</div>
				<BackToSignInLink />
			</AuthCard>
		);
	}

	return (
		<AuthCard title='forgot password'>
			<p className='mb-8 text-sm text-muted'>
				Enter the e-mail address of your account to get a link to choose a new password.
			</p>
			<EmailForm
				submitLabel='Send the link'
				isPending={request.isPending}
				onSubmit={(email) => request.mutate(email)}
			/>
			<BackToSignInLink />
		</AuthCard>
	);
};
