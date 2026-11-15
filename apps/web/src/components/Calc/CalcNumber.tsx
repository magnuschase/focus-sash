'use client';

import { Input, cn } from '@focus-sash/ui';
import { useState } from 'react';

/**
 * A compact number field, kept within its range as it is typed. It can be emptied to type a new
 * number (e.g. "0" to "20"): it counts as its minimum until something is typed or it loses focus.
 */
export const CalcNumber = ({
	label,
	value,
	min,
	max,
	onChange,
	className,
}: {
	label: string;
	value: number;
	min: number;
	max: number;
	onChange: (value: number) => void;
	className?: string;
}) => {
	const [emptied, setEmptied] = useState(false);

	return (
		<Input
			type='number'
			inputMode='numeric'
			aria-label={label}
			value={emptied && value === min ? '' : value}
			min={min}
			max={max}
			className={cn('h-8 px-1.5 text-center', className)}
			onChange={(event) => {
				const typed = Number.parseInt(event.target.value, 10);
				setEmptied(Number.isNaN(typed));
				onChange(Math.min(max, Math.max(min, Number.isNaN(typed) ? min : typed)));
			}}
			onBlur={() => setEmptied(false)}
		/>
	);
};
