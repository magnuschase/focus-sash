'use client';

import { useController, useFormContext, type FieldValues } from 'react-hook-form';
import type { IFormFieldRHFProps } from '../../../types/FormField.interface';
import { Switch } from '../../ui/switch';
import { FormFieldWrapperRHF } from './FormFieldWrapperRHF';

export const SwitchFormFieldRHF = <TFieldValues extends FieldValues>({
	name,
	label,
	description,
	disabled = false,
	hideErrorMessage,
	tooltip,
	'data-testid': dataTestId,
}: Omit<IFormFieldRHFProps<TFieldValues>, 'placeholder'>) => {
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
			<span className='flex w-fit'>
				<Switch
					id={name}
					ref={field.ref}
					checked={Boolean(field.value)}
					onCheckedChange={field.onChange}
					onBlur={field.onBlur}
					disabled={field.disabled}
					aria-invalid={fieldState.invalid || undefined}
					data-testid={dataTestId}
				/>
			</span>
		</FormFieldWrapperRHF>
	);
};
