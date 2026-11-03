import type { ReactNode } from 'react';
import type { IFormFieldProps } from '../../types/FormField.interface';
import { ToggleGroup, ToggleGroupItem } from '../ui/toggle-group';
import { FormFieldWrapper } from './FormFieldWrapper';

export interface IToggleGroupOption<TValue extends string> {
	label: ReactNode;
	value: TValue;
	disabled?: boolean;
}

export interface IToggleGroupFormFieldProps<TValue extends string> extends Omit<
	IFormFieldProps<TValue | undefined, TValue | undefined>,
	'placeholder'
> {
	options: IToggleGroupOption<TValue>[];
	size?: 'sm' | 'default' | 'lg';
	variant?: 'default' | 'outline';
	spacing?: number;
	itemClassName?: string;
}

/** One of a few options as a row of toggles, e.g. Bo1 or Bo3. */
export const ToggleGroupFormField = <TValue extends string>({
	name,
	label,
	description,
	hideErrorMessage,
	error,
	tooltip,
	value,
	onChange,
	options,
	disabled = false,
	size,
	variant = 'outline',
	spacing,
	className,
	itemClassName,
	'data-testid': dataTestId,
}: IToggleGroupFormFieldProps<TValue>) => (
	<FormFieldWrapper
		name={name}
		label={label}
		description={description}
		hideErrorMessage={hideErrorMessage}
		error={error}
		tooltip={tooltip}
	>
		<ToggleGroup
			id={name}
			type='single'
			aria-label={typeof label === 'string' ? label : undefined}
			value={value ?? ''}
			onValueChange={(next) => onChange((next || undefined) as TValue | undefined)}
			disabled={disabled}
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
	</FormFieldWrapper>
);
