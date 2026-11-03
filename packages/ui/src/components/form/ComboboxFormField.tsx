import type { IFormFieldProps } from '../../types/FormField.interface';
import { Combobox, type ComboboxOptionsProps, type IComboboxCommonProps } from '../ui/combobox';
import { FormFieldWrapper } from './FormFieldWrapper';

export type ComboboxFormFieldProps = IFormFieldProps<string | undefined> &
	Omit<IComboboxCommonProps, 'id' | 'invalid' | 'disabled' | 'placeholder' | 'data-testid'> &
	ComboboxOptionsProps & { clearable?: boolean };

export const ComboboxFormField = ({
	name,
	label,
	description,
	hideErrorMessage,
	error,
	tooltip,
	value,
	onChange,
	...combobox
}: ComboboxFormFieldProps) => (
	<FormFieldWrapper
		name={name}
		label={label}
		description={description}
		hideErrorMessage={hideErrorMessage}
		error={error}
		tooltip={tooltip}
	>
		<Combobox {...combobox} id={name} value={value} onChange={onChange} invalid={!!error} />
	</FormFieldWrapper>
);
