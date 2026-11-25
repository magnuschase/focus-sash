import type { ReactNode } from 'react';
import type { IFormFieldProps } from '../../types/FormField.interface';
import { cn } from '../../lib/cn';
import { ClearButton } from '../ui/clear-button';
import { Select, SelectContent, SelectTrigger, SelectValue } from '../ui/select';
import type { ComboGroup, ComboOption } from '../ui/option.type';
import { FormFieldWrapper } from './FormFieldWrapper';
import { SelectOptions } from './SelectOptions';

interface ISelectFormFieldWithGroups extends IFormFieldProps<string | undefined, string> {
	groups: ComboGroup[];
	options?: never;
	size?: 'sm' | 'default';
	/** How an option shows, in the list and once chosen; its label by default. */
	renderOption?: (option: ComboOption) => ReactNode;
	/**
	 * The value the field goes back to, e.g. a filter's "all" option: while it has another, a clear
	 * button stands in place of the chevron.
	 */
	resetValue?: string;
}

interface ISelectFormFieldWithOptions extends IFormFieldProps<string | undefined, string> {
	options: ComboOption[];
	groups?: never;
	size?: 'sm' | 'default';
	/** How an option shows, in the list and once chosen; its label by default. */
	renderOption?: (option: ComboOption) => ReactNode;
	/**
	 * The value the field goes back to, e.g. a filter's "all" option: while it has another, a clear
	 * button stands in place of the chevron.
	 */
	resetValue?: string;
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
	renderOption,
	resetValue,
	value,
	onChange,
	error,
	tooltip,
	'data-testid': dataTestId,
}: SelectFormFieldProps) => {
	const clearable = resetValue !== undefined && value !== resetValue && !disabled;
	return (
		<FormFieldWrapper
			name={name}
			label={label}
			description={description}
			hideErrorMessage={hideErrorMessage}
			error={error}
			tooltip={tooltip}
		>
			{/* The clear button sits next to the trigger, not in it: a button cannot hold another. */}
			<div className='relative w-full min-w-0'>
				<Select name={name} value={value} onValueChange={onChange}>
					<SelectTrigger
						id={name}
						size={size}
						aria-invalid={!!error}
						disabled={disabled}
						data-testid={dataTestId}
						hideIcon={clearable}
						className={cn('w-full', clearable && 'pr-9 data-[size=sm]:pr-7')}
					>
						<SelectValue placeholder={placeholder} />
					</SelectTrigger>
					<SelectContent>
						<SelectOptions groups={groups} options={options} renderOption={renderOption} />
					</SelectContent>
				</Select>
				{clearable && (
					<ClearButton
						size={size}
						label={typeof label === 'string' ? `Clear ${label.toLowerCase()}` : 'Clear'}
						onClick={() => onChange(resetValue)}
					/>
				)}
			</div>
		</FormFieldWrapper>
	);
};
