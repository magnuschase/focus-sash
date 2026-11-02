import type { InputHTMLAttributes } from 'react';
import { resolveAutoComplete, type AutoCompleteProp } from '../../lib/autocomplete';
import type { IFormFieldProps } from '../../types/FormField.interface';
import { Input } from '../ui/input';
import { FormFieldWrapper } from './FormFieldWrapper';
import { LengthCounter } from './LengthCounter';

export interface IInputFormFieldProps extends IFormFieldProps<string> {
	type?: InputHTMLAttributes<HTMLInputElement>['type'];
	maxLength?: number;
	autocomplete?: AutoCompleteProp;
}

export const InputFormField = ({
	name,
	value,
	placeholder,
	label,
	description,
	disabled = false,
	hideErrorMessage,
	type = 'text',
	error,
	onChange,
	tooltip,
	maxLength,
	'data-testid': dataTestId,
	autocomplete = true,
}: IInputFormFieldProps) => (
	<FormFieldWrapper
		name={name}
		label={label}
		labelRight={
			maxLength === undefined ? undefined : <LengthCounter value={value} maxLength={maxLength} />
		}
		description={description}
		hideErrorMessage={hideErrorMessage}
		error={error}
		tooltip={tooltip}
	>
		<Input
			id={name}
			name={name}
			type={type}
			placeholder={placeholder}
			disabled={disabled}
			aria-invalid={!!error}
			autoComplete={resolveAutoComplete(autocomplete)}
			value={value}
			onChange={(event) => onChange(event.target.value)}
			onBlur={(event) => {
				// Over-long values are allowed while typing (the counter turns red) and cut on blur.
				if (maxLength !== undefined && event.target.value.length > maxLength) {
					onChange(event.target.value.slice(0, maxLength));
				}
			}}
			data-testid={dataTestId}
		/>
	</FormFieldWrapper>
);
