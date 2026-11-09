'use client';

import { useSignIn, useSignUp } from '@focus-sash/hooks';
import {
	Button,
	Card,
	InputFormFieldRHF,
	PasswordInputFormFieldRHF,
	Spinner,
} from '@focus-sash/ui';
import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { discordSignInError } from '@/lib/discordSignInError';
import { createAuthFormSchema, type AuthFormValues } from '@/lib/schemas/auth/authForm.schema';
import { SESSION_EXPIRED_PARAM } from '@/lib/sessionExpiredParam';
import { toSafeNextPath } from '@/lib/toSafeNextPath';
import { DiscordSignInButton } from './DiscordSignInButton';

type Mode = 'sign-in' | 'sign-up';

export const LoginForm = () => {
	const router = useRouter();
	const searchParams = useSearchParams();
	const [mode, setMode] = useState<Mode>('sign-in');
	const signIn = useSignIn();
	const signUp = useSignUp();
	const isSignUp = mode === 'sign-up';
	const next = toSafeNextPath(searchParams.get('next'));
	const discordError = discordSignInError(searchParams.get('error'));

	const form = useForm<AuthFormValues>({
		resolver: zodResolver(createAuthFormSchema(isSignUp)),
		defaultValues: { name: '', email: '', password: '' },
	});

	const onSubmit = async (values: AuthFormValues) => {
		try {
			if (isSignUp) {
				await signUp.mutateAsync({ ...values, name: values.name ?? '' });
			} else {
				await signIn.mutateAsync({ email: values.email, password: values.password });
			}
		} catch {
			// The mutation's hook shows the error.
			return;
		}
		router.replace(next);
		router.refresh();
	};

	const isPending = signIn.isPending || signUp.isPending;

	return (
		<Card className='w-full max-w-md bg-surface/85 backdrop-blur'>
			<p className='mb-1 font-sans text-3xl font-semibold tracking-tight'>
				{isSignUp ? 'create account' : 'sign in'}
			</p>
			{searchParams.has(SESSION_EXPIRED_PARAM) && (
				<p
					role='status'
					className='mb-6 rounded-lg border border-accent/40 bg-accent-muted px-4 py-3 text-sm'
				>
					Your session has expired. Sign in again to continue.
				</p>
			)}
			{discordError && (
				<p
					role='alert'
					className='mb-6 rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-sm'
				>
					{discordError}
				</p>
			)}
			<p className='mb-8 text-sm text-muted'>
				{isSignUp
					? 'Start logging your games and building matchup plans.'
					: 'Welcome back, trainer.'}
			</p>

			<FormProvider {...form}>
				<form className='flex flex-col gap-5' onSubmit={form.handleSubmit(onSubmit)} noValidate>
					{isSignUp && (
						<InputFormFieldRHF<AuthFormValues> name='name' label='Name' autocomplete='nickname' />
					)}
					<InputFormFieldRHF<AuthFormValues>
						name='email'
						label='E-mail'
						type='email'
						autocomplete='email'
					/>
					<PasswordInputFormFieldRHF<AuthFormValues>
						name='password'
						label='Password'
						autocomplete={isSignUp ? 'new-password' : 'current-password'}
					/>

					<Button type='submit' variant='primary' size='lg' disabled={isPending}>
						{isPending && <Spinner className='text-white' />}
						{isSignUp ? 'Create account' : 'Sign in'}
					</Button>
					<DiscordSignInButton next={next} />
				</form>
			</FormProvider>

			<Button
				variant='link'
				size='sm'
				className='mt-6 px-0'
				onClick={() => setMode(isSignUp ? 'sign-in' : 'sign-up')}
			>
				{isSignUp ? '> already have an account? sign in' : '> no account yet? create one'}
			</Button>
			<p className='mt-4 text-xs leading-relaxed text-muted'>
				By continuing you accept the{' '}
				<Link href='/terms' className='text-link hover:underline'>
					Terms and Conditions
				</Link>
				. The{' '}
				<Link href='/privacy' className='text-link hover:underline'>
					Privacy Policy
				</Link>{' '}
				explains how your data is handled.
			</p>
		</Card>
	);
};
