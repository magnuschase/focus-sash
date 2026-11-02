'use client';

import { useSignIn, useSignUp } from '@focus-sash/hooks';
import { Button, Card, FieldError, Input, MonoLabel, Spinner } from '@focus-sash/ui';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { createAuthFormSchema, type AuthFormValues } from '@/lib/schemas/auth/authForm.schema';
import { SESSION_EXPIRED_PARAM } from '@/lib/sessionExpiredParam';

type Mode = 'sign-in' | 'sign-up';

export const LoginForm = () => {
	const router = useRouter();
	const searchParams = useSearchParams();
	const [mode, setMode] = useState<Mode>('sign-in');
	const signIn = useSignIn();
	const signUp = useSignUp();
	const isSignUp = mode === 'sign-up';

	const {
		register,
		handleSubmit,
		formState: { errors },
	} = useForm<AuthFormValues>({
		resolver: zodResolver(createAuthFormSchema(isSignUp)),
	});

	const onSubmit = async (values: AuthFormValues) => {
		if (isSignUp) {
			await signUp.mutateAsync({ ...values, name: values.name ?? '' });
		} else {
			await signIn.mutateAsync({ email: values.email, password: values.password });
		}
		const next = searchParams.get('next');
		router.replace(next?.startsWith('/') ? next : '/');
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
			<p className='mb-8 text-sm text-muted'>
				{isSignUp
					? 'Start logging your games and building matchup plans.'
					: 'Welcome back, trainer.'}
			</p>

			<form className='flex flex-col gap-5' onSubmit={handleSubmit(onSubmit)} noValidate>
				{isSignUp && (
					<label className='flex flex-col gap-2' htmlFor='name'>
						<MonoLabel>Name</MonoLabel>
						<Input
							id='name'
							autoComplete='nickname'
							aria-invalid={Boolean(errors.name)}
							{...register('name')}
						/>
						{errors.name && <FieldError>{errors.name.message}</FieldError>}
					</label>
				)}
				<label className='flex flex-col gap-2' htmlFor='email'>
					<MonoLabel>E-mail</MonoLabel>
					<Input
						id='email'
						type='email'
						autoComplete='email'
						aria-invalid={Boolean(errors.email)}
						{...register('email')}
					/>
					{errors.email && <FieldError>{errors.email.message}</FieldError>}
				</label>
				<label className='flex flex-col gap-2' htmlFor='password'>
					<MonoLabel>Password</MonoLabel>
					<Input
						id='password'
						type='password'
						autoComplete={isSignUp ? 'new-password' : 'current-password'}
						aria-invalid={Boolean(errors.password)}
						{...register('password')}
					/>
					{errors.password && <FieldError>{errors.password.message}</FieldError>}
				</label>

				<Button type='submit' variant='primary' size='lg' disabled={isPending}>
					{isPending && <Spinner className='text-white' />}
					{isSignUp ? 'Create account' : 'Sign in'}
				</Button>
			</form>

			<Button
				variant='link'
				size='sm'
				className='mt-6 px-0'
				onClick={() => setMode(isSignUp ? 'sign-in' : 'sign-up')}
			>
				{isSignUp ? '> already have an account? sign in' : '> no account yet? create one'}
			</Button>
		</Card>
	);
};
