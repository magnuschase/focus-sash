import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, cn } from '@focus-sash/ui';

/** A compact select: the calculator has too many fields for labels above them. */
export const CalcSelect = ({
	label,
	value,
	options,
	onChange,
	className,
}: {
	label: string;
	value: string;
	options: Array<{ value: string; label: string }>;
	onChange: (value: string) => void;
	className?: string;
}) => (
	<Select value={value} onValueChange={onChange}>
		<SelectTrigger size='sm' aria-label={label} className={cn('w-full px-2', className)}>
			<SelectValue />
		</SelectTrigger>
		<SelectContent>
			{options.map((option) => (
				<SelectItem key={option.value} value={option.value}>
					{option.label}
				</SelectItem>
			))}
		</SelectContent>
	</Select>
);
