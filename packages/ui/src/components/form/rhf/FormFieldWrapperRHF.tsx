import type { FieldValues } from 'react-hook-form';
import { cn } from '../../../lib/cn';
import type { IFormFieldWrapperRHFProps } from '../../../types/FormField.interface';
import { Field, FieldDescription, FieldError } from '../../ui/field';
import { FieldLabelRow } from '../FieldLabelRow';

export const FormFieldWrapperRHF = <TFieldValues extends FieldValues>({
	children,
	className,
	style,
	name,
	fieldState,
	description,
	hideErrorMessage = false,
	label,
	labelRight,
	tooltip,
}: IFormFieldWrapperRHFProps<TFieldValues>) => (
	<Field data-invalid={fieldState.invalid} className={cn('gap-2', className)} style={style}>
		<FieldLabelRow name={name} label={label} labelRight={labelRight} tooltip={tooltip} />
		{children}
		<FieldDescription>{description}</FieldDescription>
		{fieldState.invalid && !hideErrorMessage && <FieldError errors={[fieldState.error]} />}
	</Field>
);
