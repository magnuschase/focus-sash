import { cn } from '../../lib/cn';
import type { IFormFieldWrapperProps } from '../../types/FormField.interface';
import { Field, FieldDescription, FieldError } from '../ui/field';
import { FieldLabelRow } from './FieldLabelRow';

export const FormFieldWrapper = ({
	children,
	className,
	style,
	name,
	description,
	hideErrorMessage = false,
	label,
	labelRight,
	error,
	tooltip,
}: IFormFieldWrapperProps) => (
	<Field data-invalid={!!error} className={cn('gap-2', className)} style={style}>
		<FieldLabelRow name={name} label={label} labelRight={labelRight} tooltip={tooltip} />
		{children}
		{/* Only when there is one: an empty one would leave a gap under the control. */}
		{description && <FieldDescription>{description}</FieldDescription>}
		{error && !hideErrorMessage && <FieldError errors={[{ message: error }]} />}
	</Field>
);
