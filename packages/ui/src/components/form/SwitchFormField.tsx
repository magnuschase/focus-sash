import type { IFormFieldProps } from '../../types/FormField.interface';
import { Switch } from '../ui/switch';
import { FormFieldWrapper } from './FormFieldWrapper';

export const SwitchFormField = ({
	name,
	label,
	description,
	disabled = false,
	hideErrorMessage,
	error,
	tooltip,
	value,
	onChange,
	'data-testid': dataTestId,
}: Omit<IFormFieldProps<boolean>, 'placeholder'>) => (
	<FormFieldWrapper
		name={name}
		label={label}
		description={description}
		hideErrorMessage={hideErrorMessage}
		error={error}
		tooltip={tooltip}
	>
		<span className='flex w-fit'>
			<Switch
				id={name}
				checked={value}
				onCheckedChange={onChange}
				disabled={disabled}
				aria-invalid={!!error || undefined}
				data-testid={dataTestId}
			/>
		</span>
	</FormFieldWrapper>
);
