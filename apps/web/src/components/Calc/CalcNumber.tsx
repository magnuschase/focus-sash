import { Input, cn } from '@focus-sash/ui';

/** A compact number field, kept within its range as it is typed. */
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
}) => (
	<Input
		type='number'
		inputMode='numeric'
		aria-label={label}
		value={value}
		min={min}
		max={max}
		className={cn('h-8 px-1.5 text-center', className)}
		onChange={(event) => {
			const typed = Number.parseInt(event.target.value, 10);
			onChange(Math.min(max, Math.max(min, Number.isNaN(typed) ? min : typed)));
		}}
	/>
);
