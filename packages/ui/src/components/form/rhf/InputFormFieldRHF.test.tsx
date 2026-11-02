import { zodResolver } from '@hookform/resolvers/zod';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { InputFormFieldRHF } from './InputFormFieldRHF';
import { PasswordInputFormFieldRHF } from './PasswordInputFormFieldRHF';

const Schema = z.object({
	email: z.email('Enter a valid e-mail'),
	password: z.string().min(8, 'At least 8 characters'),
});
type FormValues = z.infer<typeof Schema>;

const TestForm = ({
	onSubmit,
	children,
}: {
	onSubmit: (values: FormValues) => void;
	children: ReactNode;
}) => {
	const form = useForm<FormValues>({
		resolver: zodResolver(Schema),
		defaultValues: { email: '', password: '' },
	});
	return (
		<FormProvider {...form}>
			<form onSubmit={form.handleSubmit(onSubmit)}>
				{children}
				<button type='submit'>Submit</button>
			</form>
		</FormProvider>
	);
};

describe('RHF form fields', () => {
	it('links the label to the input and shows validation errors from the schema', async () => {
		const onSubmit = vi.fn();
		render(
			<TestForm onSubmit={onSubmit}>
				<InputFormFieldRHF<FormValues> name='email' label='E-mail' />
				<PasswordInputFormFieldRHF<FormValues> name='password' label='Password' />
			</TestForm>
		);

		fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: 'not-an-email' } });
		fireEvent.click(screen.getByRole('button', { name: 'Submit' }));

		expect(await screen.findByText('Enter a valid e-mail')).toBeInTheDocument();
		expect(screen.getByText('At least 8 characters')).toBeInTheDocument();
		expect(screen.getByLabelText('E-mail')).toHaveAttribute('aria-invalid', 'true');
		expect(onSubmit).not.toHaveBeenCalled();
	});

	it('submits typed values', async () => {
		const onSubmit = vi.fn();
		render(
			<TestForm onSubmit={onSubmit}>
				<InputFormFieldRHF<FormValues> name='email' label='E-mail' />
				<PasswordInputFormFieldRHF<FormValues> name='password' label='Password' />
			</TestForm>
		);

		fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: 'ash@example.com' } });
		fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'pikachu123' } });
		fireEvent.click(screen.getByRole('button', { name: 'Submit' }));

		await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
		expect(onSubmit.mock.calls[0]?.[0]).toEqual({
			email: 'ash@example.com',
			password: 'pikachu123',
		});
	});
});
