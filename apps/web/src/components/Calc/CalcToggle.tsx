import { Toggle, cn } from '@focus-sash/ui';
import type { ReactNode } from 'react';

/** A small on/off button, e.g. Crit or Reflect; the hint shows on hover. */
export const CalcToggle = ({
	label,
	hint,
	pressed,
	onChange,
	className,
	children,
}: {
	label: string;
	hint?: string;
	pressed: boolean;
	onChange: (pressed: boolean) => void;
	className?: string;
	children?: ReactNode;
}) => (
	<Toggle
		size='sm'
		variant='outline'
		aria-label={label}
		title={hint}
		pressed={pressed}
		onPressedChange={onChange}
		className={cn('px-2', className)}
	>
		{children ?? label}
	</Toggle>
);
