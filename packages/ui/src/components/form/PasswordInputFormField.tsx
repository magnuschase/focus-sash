import { resolveAutoComplete, type AutoCompleteProp } from '../../lib/autocomplete';
import type { IFormFieldProps } from '../../types/FormField.interface';
import { PasswordInput } from '../ui/password-input';
import { FormFieldWrapper } from './FormFieldWrapper';

export interface IPasswordInputFormFieldProps extends IFormFieldProps<string> {
	autocomplete?: AutoCompleteProp;
}

export const PasswordInputFormField = ({
	name,
	value,
	placeholder,
	label,
	description,
	disabled = false,
	hideErrorMessage,
	error,
	onChange,
	tooltip,
	'data-testid': dataTestId,
	autocomplete = true,
}: IPasswordInputFormFieldProps) => (
	<FormFieldWrapper
		name={name}
		label={label}
		description={description}
		hideErrorMessage={hideErrorMessage}
		error={error}
		tooltip={tooltip}
	>
		<PasswordInput
			id={name}
			name={name}
			placeholder={placeholder}
			disabled={disabled}
			aria-invalid={!!error}
			autoComplete={resolveAutoComplete(autocomplete)}
			value={value}
			onChange={(event) => onChange(event.target.value)}
			data-testid={dataTestId}
		/>
	</FormFieldWrapper>
);
