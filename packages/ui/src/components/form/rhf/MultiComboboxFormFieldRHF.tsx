'use client';

import { useController, useFormContext, type FieldValues } from 'react-hook-form';
import type { IFormFieldRHFProps } from '../../../types/FormField.interface';
import type { ComboboxOptionsProps, IComboboxCommonProps } from '../../ui/combobox';
import { MultiCombobox } from '../../ui/multi-combobox';
import { FormFieldWrapperRHF } from './FormFieldWrapperRHF';

export type MultiComboboxFormFieldRHFProps<TFieldValues extends FieldValues> =
	IFormFieldRHFProps<TFieldValues> &
		Omit<
			IComboboxCommonProps,
			'id' | 'invalid' | 'disabled' | 'placeholder' | 'onBlur' | 'data-testid'
		> &
		ComboboxOptionsProps & { max?: number; showSelectedAsPills?: boolean };

export const MultiComboboxFormFieldRHF = <TFieldValues extends FieldValues>({
	name,
	label,
	description,
	disabled = false,
	hideErrorMessage,
	tooltip,
	...combobox
}: MultiComboboxFormFieldRHFProps<TFieldValues>) => {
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
			<MultiCombobox
				{...combobox}
				id={name}
				value={field.value ?? []}
				onChange={field.onChange}
				onBlur={field.onBlur}
				disabled={field.disabled}
				invalid={fieldState.invalid}
			/>
		</FormFieldWrapperRHF>
	);
};
