'use client';

import {
	AUTH_ERROR_CODE,
	clearSession,
	hasAuthErrorCode,
	useResetPassword,
} from '@focus-sash/hooks';
import { Button, PasswordInputFormFieldRHF, Spinner } from '@focus-sash/ui';
import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { FormProvider, useForm } from 'react-hook-form';
import { PASSWORD_CHANGED_PARAM } from '@/lib/passwordChangedParam';
import {
	NewPasswordFormSchema,
	type NewPasswordFormValues,
} from '@/lib/schemas/auth/newPasswordForm.schema';
import { signOutAndLeave } from '@/lib/signOutAndLeave';
import { AuthCard } from './AuthCard';
import { BackToSignInLink } from './BackToSignInLink';

/** `token` comes from the e-mailed link, null when the link did not work. */
export const ResetPasswordForm = ({ token }: { token: string | null }) => {
	const resetPassword = useResetPassword();
	const form = useForm<NewPasswordFormValues>({
		resolver: zodResolver(NewPasswordFormSchema),
		defaultValues: { password: '' },
	});

	if (token === null || hasAuthErrorCode(resetPassword.error, AUTH_ERROR_CODE.InvalidToken)) {
		return (
			<AuthCard title='link does not work'>
				<p className='mb-8 text-sm text-muted'>
					Links to choose a new password work once, for an hour. Ask for a new one.
				</p>
				<Button asChild variant='primary' size='lg' className='w-full'>
					<Link href='/forgot-password'>Get a new link</Link>
				</Button>
				<BackToSignInLink />
			</AuthCard>
		);
	}

	const onSubmit = async ({ password }: NewPasswordFormValues) => {
		try {
			// The reset ends every session of the account, so this browser signs out with it.
			await signOutAndLeave(async () => {
				await resetPassword.mutateAsync({ token, newPassword: password });
				await clearSession();
			}, `/login?${PASSWORD_CHANGED_PARAM}=1`);
		} catch {
			// The mutation's hook shows the error, or the page does (above).
		}
	};

	return (
		<AuthCard title='choose a new password'>
			<p className='mb-8 text-sm text-muted'>It signs you out on every device.</p>
			<FormProvider {...form}>
				<form className='flex flex-col gap-5' onSubmit={form.handleSubmit(onSubmit)} noValidate>
					<PasswordInputFormFieldRHF<NewPasswordFormValues>
						name='password'
						label='New password'
						autocomplete='new-password'
					/>
					<Button type='submit' variant='primary' size='lg' disabled={resetPassword.isPending}>
						{resetPassword.isPending && <Spinner className='text-white' />}
						Change password
					</Button>
				</form>
			</FormProvider>
		</AuthCard>
	);
};
