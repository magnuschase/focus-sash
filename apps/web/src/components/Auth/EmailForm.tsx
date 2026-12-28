'use client';

import { Button, InputFormFieldRHF, Spinner } from '@focus-sash/ui';
import { zodResolver } from '@hookform/resolvers/zod';
import { FormProvider, useForm } from 'react-hook-form';
import { EmailFormSchema, type EmailFormValues } from '@/lib/schemas/auth/emailForm.schema';

interface IEmailFormProps {
	submitLabel: string;
	isPending: boolean;
	onSubmit: (email: string) => void;
}

/** Asks for an address to send a link to. */
export const EmailForm = ({ submitLabel, isPending, onSubmit }: IEmailFormProps) => {
	const form = useForm<EmailFormValues>({
		resolver: zodResolver(EmailFormSchema),
		defaultValues: { email: '' },
	});

	return (
		<FormProvider {...form}>
			<form
				className='flex flex-col gap-5'
				onSubmit={form.handleSubmit(({ email }) => onSubmit(email))}
				noValidate
			>
				<InputFormFieldRHF<EmailFormValues>
					name='email'
					label='E-mail'
					type='email'
					autocomplete='email'
				/>
				<Button type='submit' variant='primary' size='lg' disabled={isPending}>
					{isPending && <Spinner className='text-white' />}
					{submitLabel}
				</Button>
			</form>
		</FormProvider>
	);
};
