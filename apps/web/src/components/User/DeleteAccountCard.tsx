'use client';

import { USER_ROLE, type Me } from '@focus-sash/contracts';
import { useDeleteAccount, useHasPassword } from '@focus-sash/hooks';
import {
	Button,
	Card,
	CardDescription,
	CardHeader,
	CardTitle,
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
	InputFormFieldRHF,
	PasswordInputFormFieldRHF,
	Spinner,
} from '@focus-sash/ui';
import { zodResolver } from '@hookform/resolvers/zod';
import { Trash2 } from 'lucide-react';
import { FormProvider, useForm } from 'react-hook-form';
import {
	createDeleteAccountFormSchema,
	type DeleteAccountFormValues,
} from '@/lib/schemas/user/deleteAccountForm.schema';
import { signOutAndLeave } from '@/lib/signOutAndLeave';
import { LoadError } from '../AppShell/LoadError';

const DeleteAccountForm = ({ email, hasPassword }: { email: string; hasPassword: boolean }) => {
	const deleteAccount = useDeleteAccount();
	const form = useForm<DeleteAccountFormValues>({
		resolver: zodResolver(createDeleteAccountFormSchema(hasPassword ? null : email)),
		defaultValues: { confirmation: '' },
	});

	const onSubmit = async ({ confirmation }: DeleteAccountFormValues) => {
		try {
			await signOutAndLeave(() =>
				deleteAccount.mutateAsync(hasPassword ? confirmation : undefined)
			);
		} catch {
			// The mutation's hook shows the error.
		}
	};

	return (
		<FormProvider {...form}>
			<form className='flex flex-col gap-5' onSubmit={form.handleSubmit(onSubmit)} noValidate>
				{hasPassword ? (
					<PasswordInputFormFieldRHF<DeleteAccountFormValues>
						name='confirmation'
						label='Password'
						autocomplete='current-password'
					/>
				) : (
					<InputFormFieldRHF<DeleteAccountFormValues>
						name='confirmation'
						label={`Type ${email} to confirm`}
						autocomplete='off'
					/>
				)}
				<DialogFooter>
					<DialogClose asChild>
						<Button type='button' variant='secondary'>
							Cancel
						</Button>
					</DialogClose>
					<Button type='submit' variant='danger' disabled={deleteAccount.isPending}>
						{deleteAccount.isPending && <Spinner className='text-white' />}
						Delete my account
					</Button>
				</DialogFooter>
			</form>
		</FormProvider>
	);
};

/** Deletes the account and everything in it. Admins have to be made users first. */
export const DeleteAccountCard = ({ me }: { me: Me }) => {
	const { data: hasPassword, isError } = useHasPassword();

	return (
		<Card>
			<CardHeader>
				<CardTitle>delete account</CardTitle>
			</CardHeader>
			{me.role === USER_ROLE.Admin ? (
				<CardDescription>
					Admins cannot delete their account. Another admin has to make you a user first.
				</CardDescription>
			) : (
				<>
					<CardDescription>
						Permanently deletes your account and everything in it: teams, matches, notes, plans and
						imports.
					</CardDescription>
					<Dialog>
						<DialogTrigger asChild>
							<Button variant='danger' className='mt-6'>
								<Trash2 aria-hidden />
								Delete account
							</Button>
						</DialogTrigger>
						<DialogContent>
							<DialogHeader>
								<DialogTitle>delete your account?</DialogTitle>
								<DialogDescription>
									Your teams, matches, notes, plans and imports will be deleted. This cannot be
									undone.
								</DialogDescription>
							</DialogHeader>
							{hasPassword === undefined ? (
								<div className='flex justify-center py-4'>
									{isError ? (
										<LoadError what='your sign-in methods' />
									) : (
										<Spinner className='size-6' />
									)}
								</div>
							) : (
								<DeleteAccountForm email={me.email} hasPassword={hasPassword} />
							)}
						</DialogContent>
					</Dialog>
				</>
			)}
		</Card>
	);
};
