import type { IFormFieldProps } from '../../types/FormField.interface';
import type { ComboboxOptionsProps, IComboboxCommonProps } from '../ui/combobox';
import { MultiCombobox } from '../ui/multi-combobox';
import { FormFieldWrapper } from './FormFieldWrapper';

export type MultiComboboxFormFieldProps = IFormFieldProps<string[]> &
	Omit<IComboboxCommonProps, 'id' | 'invalid' | 'disabled' | 'placeholder' | 'data-testid'> &
	ComboboxOptionsProps & { max?: number; showSelectedAsPills?: boolean };

export const MultiComboboxFormField = ({
	name,
	label,
	description,
	hideErrorMessage,
	error,
	tooltip,
	value,
	onChange,
	...combobox
}: MultiComboboxFormFieldProps) => (
	<FormFieldWrapper
		name={name}
		label={label}
		description={description}
		hideErrorMessage={hideErrorMessage}
		error={error}
		tooltip={tooltip}
	>
		<MultiCombobox {...combobox} id={name} value={value} onChange={onChange} invalid={!!error} />
	</FormFieldWrapper>
);
