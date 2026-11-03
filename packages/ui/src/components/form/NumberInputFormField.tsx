import type { IFormFieldProps } from '../../types/FormField.interface';
import { NumberInput } from '../ui/number-input';
import { FormFieldWrapper } from './FormFieldWrapper';
import { rangeHint } from './rangeHint';

export interface INumberInputFormFieldProps extends IFormFieldProps<number | null> {
	step?: number;
	min?: number;
	max?: number;
}

export const NumberInputFormField = ({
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
	step,
	min,
	max,
	'data-testid': dataTestId,
}: INumberInputFormFieldProps) => (
	<FormFieldWrapper
		name={name}
		label={label}
		labelRight={rangeHint(min, max)}
		description={description}
		hideErrorMessage={hideErrorMessage}
		error={error}
		tooltip={tooltip}
	>
		<NumberInput
			id={name}
			value={value}
			onChange={onChange}
			step={step}
			min={min}
			max={max}
			placeholder={placeholder}
			disabled={disabled}
			invalid={!!error}
			data-testid={dataTestId}
		/>
	</FormFieldWrapper>
);
