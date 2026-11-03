import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { FormProvider, useForm } from 'react-hook-form';
import { describe, expect, it, vi } from 'vitest';
import { SwitchFormFieldRHF } from './SwitchFormFieldRHF';
import { ToggleGroupFormFieldRHF } from './ToggleGroupFormFieldRHF';

interface IValues {
	bestOf: string;
	reviewed: boolean;
}

const TestForm = ({ onSubmit }: { onSubmit: (values: IValues) => void }) => {
	const form = useForm<IValues>({ defaultValues: { bestOf: '3', reviewed: false } });
	return (
		<FormProvider {...form}>
			<form onSubmit={form.handleSubmit(onSubmit)}>
				<ToggleGroupFormFieldRHF<IValues>
					name='bestOf'
					label='Format'
					options={[
						{ value: '1', label: 'Bo1' },
						{ value: '3', label: 'Bo3' },
					]}
				/>
				<SwitchFormFieldRHF<IValues> name='reviewed' label='Reviewed' />
				<button type='submit'>Save</button>
			</form>
		</FormProvider>
	);
};

describe('toggle group and switch fields', () => {
	it('submit the picked option and the switch, and keep an option picked', async () => {
		const onSubmit = vi.fn();
		render(<TestForm onSubmit={onSubmit} />);

		fireEvent.click(screen.getByRole('radio', { name: 'Bo1' }));
		// Clicking the picked option again does not leave the field empty.
		fireEvent.click(screen.getByRole('radio', { name: 'Bo1' }));
		fireEvent.click(screen.getByRole('switch', { name: 'Reviewed' }));
		fireEvent.click(screen.getByRole('button', { name: 'Save' }));

		await waitFor(() => {
			expect(onSubmit).toHaveBeenCalledWith({ bestOf: '1', reviewed: true }, expect.anything());
		});
	});
});
