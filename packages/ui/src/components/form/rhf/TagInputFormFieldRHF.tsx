'use client';

import { useController, useFormContext, type FieldValues } from 'react-hook-form';
import type { IFormFieldRHFProps } from '../../../types/FormField.interface';
import { TagInput } from '../../ui/tag-input';
import { FormFieldWrapperRHF } from './FormFieldWrapperRHF';

export interface ITagInputFormFieldRHFProps<
	TFieldValues extends FieldValues,
> extends IFormFieldRHFProps<TFieldValues> {
	suggestions?: string[];
}

export const TagInputFormFieldRHF = <TFieldValues extends FieldValues>({
	name,
	label,
	description,
	placeholder,
	disabled = false,
	hideErrorMessage,
	tooltip,
	suggestions,
	'data-testid': dataTestId,
}: ITagInputFormFieldRHFProps<TFieldValues>) => {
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
			<TagInput
				id={name}
				ref={field.ref}
				value={(field.value as string[] | undefined) ?? []}
				onChange={field.onChange}
				onBlur={field.onBlur}
				suggestions={suggestions}
				placeholder={placeholder}
				disabled={field.disabled}
				invalid={fieldState.invalid}
				data-testid={dataTestId}
			/>
		</FormFieldWrapperRHF>
	);
};
