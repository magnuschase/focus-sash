'use client';

import type { InputHTMLAttributes } from 'react';
import { useController, useFormContext, type FieldValues } from 'react-hook-form';
import { resolveAutoComplete, type AutoCompleteProp } from '../../../lib/autocomplete';
import type { IFormFieldRHFProps } from '../../../types/FormField.interface';
import { Input } from '../../ui/input';
import { LengthCounter } from '../LengthCounter';
import { FormFieldWrapperRHF } from './FormFieldWrapperRHF';

export interface IInputFormFieldRHFProps<
	TFieldValues extends FieldValues,
> extends IFormFieldRHFProps<TFieldValues> {
	type?: InputHTMLAttributes<HTMLInputElement>['type'];
	maxLength?: number;
	autocomplete?: AutoCompleteProp;
}

export const InputFormFieldRHF = <TFieldValues extends FieldValues>({
	name,
	placeholder,
	label,
	description,
	disabled = false,
	hideErrorMessage,
	type = 'text',
	tooltip,
	maxLength,
	'data-testid': dataTestId,
	autocomplete = true,
}: IInputFormFieldRHFProps<TFieldValues>) => {
	const { control } = useFormContext<TFieldValues>();
	const { fieldState, field } = useController({ name, control, disabled });
	const value = field.value as string | undefined;

	return (
		<FormFieldWrapperRHF
			name={name}
			label={label}
			labelRight={
				maxLength === undefined ? undefined : <LengthCounter value={value} maxLength={maxLength} />
			}
			description={description}
			fieldState={fieldState}
			hideErrorMessage={hideErrorMessage}
			tooltip={tooltip}
		>
			<Input
				id={name}
				type={type}
				placeholder={placeholder}
				aria-invalid={fieldState.invalid}
				data-testid={dataTestId}
				autoComplete={resolveAutoComplete(autocomplete)}
				{...field}
				value={value ?? ''}
				onBlur={(event) => {
					if (maxLength !== undefined && event.target.value.length > maxLength) {
						field.onChange(event.target.value.slice(0, maxLength));
					}
					field.onBlur();
				}}
			/>
		</FormFieldWrapperRHF>
	);
};
