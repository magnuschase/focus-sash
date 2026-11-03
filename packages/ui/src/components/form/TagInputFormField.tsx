import type { IFormFieldProps } from '../../types/FormField.interface';
import { TagInput } from '../ui/tag-input';
import { FormFieldWrapper } from './FormFieldWrapper';

export interface ITagInputFormFieldProps extends IFormFieldProps<string[]> {
	suggestions?: string[];
}

export const TagInputFormField = ({
	name,
	label,
	description,
	placeholder,
	disabled = false,
	hideErrorMessage,
	error,
	tooltip,
	value,
	onChange,
	suggestions,
	'data-testid': dataTestId,
}: ITagInputFormFieldProps) => (
	<FormFieldWrapper
		name={name}
		label={label}
		description={description}
		hideErrorMessage={hideErrorMessage}
		error={error}
		tooltip={tooltip}
	>
		<TagInput
			id={name}
			value={value}
			onChange={onChange}
			suggestions={suggestions}
			placeholder={placeholder}
			disabled={disabled}
			invalid={!!error}
			data-testid={dataTestId}
		/>
	</FormFieldWrapper>
);
