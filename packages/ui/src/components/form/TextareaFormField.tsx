import type { IFormFieldProps } from '../../types/FormField.interface';
import { Textarea } from '../ui/textarea';
import { FormFieldWrapper } from './FormFieldWrapper';

export interface ITextareaFormFieldProps extends IFormFieldProps<string> {
	maxLength?: number;
	rows?: number;
}

export const TextareaFormField = ({
	name,
	placeholder,
	label,
	description,
	disabled = false,
	hideErrorMessage,
	error,
	value,
	onChange,
	maxLength,
	rows,
	tooltip,
	'data-testid': dataTestId,
}: ITextareaFormFieldProps) => (
	<FormFieldWrapper
		name={name}
		label={label}
		description={description}
		hideErrorMessage={hideErrorMessage}
		error={error}
		tooltip={tooltip}
	>
		<Textarea
			id={name}
			name={name}
			placeholder={placeholder}
			disabled={disabled}
			maxLength={maxLength}
			rows={rows}
			aria-invalid={!!error}
			onChange={(event) => onChange(event.target.value)}
			value={value}
			data-testid={dataTestId}
		/>
	</FormFieldWrapper>
);
