import type { CSSProperties, ReactNode } from 'react';
import type { ControllerFieldState, FieldPath, FieldValues } from 'react-hook-form';

// Props shared by the controlled and React Hook Form field components.

interface IFormFieldBase {
	description?: string | ReactNode;
	hideErrorMessage?: boolean;
	label: string | ReactNode;
	tooltip?: string | ReactNode;
	labelRight?: ReactNode;
	className?: string;
	style?: CSSProperties;
	children?: ReactNode;
}

// RHF
interface IFormFieldBaseRHFProps<
	TFieldValues extends FieldValues,
	TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
> extends IFormFieldBase {
	name: TName;
}

export interface IFormFieldWrapperRHFProps<
	TFieldValues extends FieldValues,
	TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
> extends IFormFieldBaseRHFProps<TFieldValues, TName> {
	fieldState: ControllerFieldState;
}

export interface IFormFieldRHFProps<
	TFieldValues extends FieldValues,
	TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
> extends IFormFieldBaseRHFProps<TFieldValues, TName> {
	placeholder?: string;
	disabled?: boolean;
	'data-testid'?: string;
}

// Non RHF
interface IFormFieldBaseProps extends IFormFieldBase {
	name: string;
	error: string | null;
}

export type IFormFieldWrapperProps = IFormFieldBaseProps;

export interface IFormFieldProps<T, R = T> extends IFormFieldBaseProps {
	placeholder?: string;
	disabled?: boolean;
	value: T;
	onChange: (value: R) => void;
	'data-testid'?: string;
}
