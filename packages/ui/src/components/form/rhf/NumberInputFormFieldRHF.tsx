'use client';

import { useController, useFormContext, type FieldValues } from 'react-hook-form';
import type { IFormFieldRHFProps } from '../../../types/FormField.interface';
import { NumberInput } from '../../ui/number-input';
import { rangeHint } from '../rangeHint';
import { FormFieldWrapperRHF } from './FormFieldWrapperRHF';

export interface INumberInputFormFieldRHFProps<
	TFieldValues extends FieldValues,
> extends IFormFieldRHFProps<TFieldValues> {
	step?: number;
	min?: number;
	max?: number;
}

export const NumberInputFormFieldRHF = <TFieldValues extends FieldValues>({
	name,
	label,
	description,
	placeholder,
	disabled = false,
	hideErrorMessage,
	tooltip,
	step,
	min,
	max,
	'data-testid': dataTestId,
}: INumberInputFormFieldRHFProps<TFieldValues>) => {
	const { control } = useFormContext<TFieldValues>();
	const { field, fieldState } = useController({ name, control, disabled });

	return (
		<FormFieldWrapperRHF
			name={name}
			label={label}
			labelRight={rangeHint(min, max)}
			description={description}
			fieldState={fieldState}
			hideErrorMessage={hideErrorMessage}
			tooltip={tooltip}
		>
			<NumberInput
				id={name}
				ref={field.ref}
				value={field.value ?? null}
				onChange={field.onChange}
				onBlur={field.onBlur}
				step={step}
				min={min}
				max={max}
				placeholder={placeholder}
				disabled={field.disabled}
				invalid={fieldState.invalid}
				data-testid={dataTestId}
			/>
		</FormFieldWrapperRHF>
	);
};
