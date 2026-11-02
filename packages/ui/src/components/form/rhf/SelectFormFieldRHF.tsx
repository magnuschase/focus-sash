'use client';

import { useController, useFormContext, type FieldValues } from 'react-hook-form';
import type { IFormFieldRHFProps } from '../../../types/FormField.interface';
import { Select, SelectContent, SelectTrigger, SelectValue } from '../../ui/select';
import type { ComboGroup, ComboOption } from '../../ui/option.type';
import { SelectOptions } from '../SelectOptions';
import { FormFieldWrapperRHF } from './FormFieldWrapperRHF';

interface ISelectFormFieldRHFWithGroups<
	TFieldValues extends FieldValues,
> extends IFormFieldRHFProps<TFieldValues> {
	groups: ComboGroup[];
	options?: never;
	size?: 'sm' | 'default';
}

interface ISelectFormFieldRHFWithOptions<
	TFieldValues extends FieldValues,
> extends IFormFieldRHFProps<TFieldValues> {
	options: ComboOption[];
	groups?: never;
	size?: 'sm' | 'default';
}

export type SelectFormFieldRHFProps<TFieldValues extends FieldValues> =
	ISelectFormFieldRHFWithOptions<TFieldValues> | ISelectFormFieldRHFWithGroups<TFieldValues>;

export const SelectFormFieldRHF = <TFieldValues extends FieldValues>({
	name,
	placeholder,
	label,
	description,
	disabled = false,
	hideErrorMessage,
	groups,
	options,
	size,
	tooltip,
	'data-testid': dataTestId,
}: SelectFormFieldRHFProps<TFieldValues>) => {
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
			<Select
				name={field.name}
				value={field.value}
				onValueChange={field.onChange}
				disabled={field.disabled}
			>
				<SelectTrigger
					id={name}
					ref={field.ref}
					size={size}
					aria-invalid={fieldState.invalid}
					onBlur={field.onBlur}
					data-testid={dataTestId}
				>
					<SelectValue placeholder={placeholder} />
				</SelectTrigger>
				<SelectContent>
					<SelectOptions groups={groups} options={options} />
				</SelectContent>
			</Select>
		</FormFieldWrapperRHF>
	);
};
