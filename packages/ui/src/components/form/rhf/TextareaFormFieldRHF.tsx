'use client';

import { useController, useFormContext, type FieldValues } from 'react-hook-form';
import type { IFormFieldRHFProps } from '../../../types/FormField.interface';
import { Textarea } from '../../ui/textarea';
import { FormFieldWrapperRHF } from './FormFieldWrapperRHF';

export interface ITextareaFormFieldRHFProps<
	TFieldValues extends FieldValues,
> extends IFormFieldRHFProps<TFieldValues> {
	maxLength?: number;
	rows?: number;
}

export const TextareaFormFieldRHF = <TFieldValues extends FieldValues>({
	name,
	placeholder,
	label,
	description,
	disabled = false,
	hideErrorMessage,
	maxLength,
	rows,
	tooltip,
	'data-testid': dataTestId,
}: ITextareaFormFieldRHFProps<TFieldValues>) => {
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
			<Textarea
				id={name}
				placeholder={placeholder}
				maxLength={maxLength}
				rows={rows}
				aria-invalid={fieldState.invalid}
				data-testid={dataTestId}
				{...field}
				value={field.value ?? ''}
			/>
		</FormFieldWrapperRHF>
	);
};
