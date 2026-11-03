'use client';

import { useController, useFormContext, type FieldValues } from 'react-hook-form';
import type { IFormFieldRHFProps } from '../../../types/FormField.interface';
import { Combobox, type ComboboxOptionsProps, type IComboboxCommonProps } from '../../ui/combobox';
import { FormFieldWrapperRHF } from './FormFieldWrapperRHF';

export type ComboboxFormFieldRHFProps<TFieldValues extends FieldValues> =
	IFormFieldRHFProps<TFieldValues> &
		Omit<
			IComboboxCommonProps,
			'id' | 'invalid' | 'disabled' | 'placeholder' | 'onBlur' | 'data-testid'
		> &
		ComboboxOptionsProps & { clearable?: boolean };

export const ComboboxFormFieldRHF = <TFieldValues extends FieldValues>({
	name,
	label,
	description,
	disabled = false,
	hideErrorMessage,
	tooltip,
	...combobox
}: ComboboxFormFieldRHFProps<TFieldValues>) => {
	const { control } = useFormContext<TFieldValues>();
	const { field, fieldState } = useController({ name, control, disabled });

	return (
		<FormFieldWrapperRHF
			name={name}
			label={label}
			description={description}
			fieldState={fieldState}
			hideErrorMessage={hideErrorMessage}
			tooltip={tooltip}
		>
			<Combobox
				{...combobox}
				id={name}
				value={field.value}
				onChange={field.onChange}
				onBlur={field.onBlur}
				disabled={field.disabled}
				invalid={fieldState.invalid}
			/>
		</FormFieldWrapperRHF>
	);
};
