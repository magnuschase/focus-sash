import type { IFormFieldProps } from '../../types/FormField.interface';
import { Select, SelectContent, SelectTrigger, SelectValue } from '../ui/select';
import type { ComboGroup, ComboOption } from '../ui/option.type';
import { FormFieldWrapper } from './FormFieldWrapper';
import { SelectOptions } from './SelectOptions';

interface ISelectFormFieldWithGroups extends IFormFieldProps<string | undefined, string> {
	groups: ComboGroup[];
	options?: never;
	size?: 'sm' | 'default';
}

interface ISelectFormFieldWithOptions extends IFormFieldProps<string | undefined, string> {
	options: ComboOption[];
	groups?: never;
	size?: 'sm' | 'default';
}

export type SelectFormFieldProps = ISelectFormFieldWithOptions | ISelectFormFieldWithGroups;

export const SelectFormField = ({
	name,
	placeholder,
	label,
	description,
	disabled = false,
	hideErrorMessage,
	groups,
	options,
	size,
	value,
	onChange,
	error,
	tooltip,
	'data-testid': dataTestId,
}: SelectFormFieldProps) => (
	<FormFieldWrapper
		name={name}
		label={label}
		description={description}
		hideErrorMessage={hideErrorMessage}
		error={error}
		tooltip={tooltip}
	>
		<Select name={name} value={value} onValueChange={onChange}>
			<SelectTrigger
				id={name}
				size={size}
				aria-invalid={!!error}
				disabled={disabled}
				data-testid={dataTestId}
			>
				<SelectValue placeholder={placeholder} />
			</SelectTrigger>
			<SelectContent>
				<SelectOptions groups={groups} options={options} />
			</SelectContent>
		</Select>
	</FormFieldWrapper>
);
