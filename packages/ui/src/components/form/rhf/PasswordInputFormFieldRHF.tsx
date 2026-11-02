'use client';

import { useController, useFormContext, type FieldValues } from 'react-hook-form';
import { resolveAutoComplete, type AutoCompleteProp } from '../../../lib/autocomplete';
import type { IFormFieldRHFProps } from '../../../types/FormField.interface';
import { PasswordInput } from '../../ui/password-input';
import { FormFieldWrapperRHF } from './FormFieldWrapperRHF';

export interface IPasswordInputFormFieldRHFProps<
	TFieldValues extends FieldValues,
> extends IFormFieldRHFProps<TFieldValues> {
	autocomplete?: AutoCompleteProp;
}

export const PasswordInputFormFieldRHF = <TFieldValues extends FieldValues>({
	name,
	placeholder,
	label,
	description,
	disabled = false,
	hideErrorMessage,
	tooltip,
	'data-testid': dataTestId,
	autocomplete = true,
}: IPasswordInputFormFieldRHFProps<TFieldValues>) => {
	const { control } = useFormContext<TFieldValues>();
	const { fieldState, field } = useController({ name, control, disabled });

	return (
		<FormFieldWrapperRHF
			name={name}
			label={label}
			description={description}
			fieldState={fieldState}
			hideErrorMessage={hideErrorMessage}
			tooltip={tooltip}
		>
			<PasswordInput
				id={name}
				placeholder={placeholder}
				aria-invalid={fieldState.invalid}
				data-testid={dataTestId}
				autoComplete={resolveAutoComplete(autocomplete)}
				{...field}
				value={field.value ?? ''}
			/>
		</FormFieldWrapperRHF>
	);
};
