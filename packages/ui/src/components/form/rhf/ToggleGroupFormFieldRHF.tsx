'use client';

import { useController, useFormContext, type FieldValues } from 'react-hook-form';
import type { IFormFieldRHFProps } from '../../../types/FormField.interface';
import { ToggleGroup, ToggleGroupItem } from '../../ui/toggle-group';
import type { IToggleGroupOption } from '../ToggleGroupFormField';
import { FormFieldWrapperRHF } from './FormFieldWrapperRHF';

export interface IToggleGroupFormFieldRHFProps<TFieldValues extends FieldValues> extends Omit<
	IFormFieldRHFProps<TFieldValues>,
	'placeholder'
> {
	options: IToggleGroupOption<string>[];
	size?: 'sm' | 'default' | 'lg';
	variant?: 'default' | 'outline';
	spacing?: number;
	itemClassName?: string;
}

export const ToggleGroupFormFieldRHF = <TFieldValues extends FieldValues>({
	name,
	label,
	description,
	disabled = false,
	hideErrorMessage,
	tooltip,
	options,
	size,
	variant = 'outline',
	spacing,
	className,
	itemClassName,
	'data-testid': dataTestId,
}: IToggleGroupFormFieldRHFProps<TFieldValues>) => {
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
			<ToggleGroup
				id={name}
				type='single'
				aria-label={typeof label === 'string' ? label : undefined}
				aria-invalid={fieldState.invalid || undefined}
				value={field.value ?? ''}
				// Clicking the selected toggle would clear it; a field keeps its value instead.
				onValueChange={(next) => {
					if (next) {
						field.onChange(next);
					}
				}}
				onBlur={field.onBlur}
				disabled={field.disabled}
				variant={variant}
				size={size}
				spacing={spacing}
				className={className}
				data-testid={dataTestId}
			>
				{options.map((option) => (
					<ToggleGroupItem
						key={option.value}
						value={option.value}
						disabled={option.disabled}
						className={itemClassName}
					>
						{option.label}
					</ToggleGroupItem>
				))}
			</ToggleGroup>
		</FormFieldWrapperRHF>
	);
};
