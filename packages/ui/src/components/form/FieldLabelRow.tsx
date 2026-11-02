import { Info } from 'lucide-react';
import type { ReactNode } from 'react';
import { FieldLabel } from '../ui/field';
import { Tooltip, TooltipContent, TooltipTrigger } from '../ui/tooltip';

interface IFieldLabelRowProps {
	name: string;
	label: ReactNode;
	labelRight?: ReactNode;
	tooltip?: ReactNode;
}

/** Label (optionally with an info tooltip) plus the right-hand hint; shared by both field wrappers. */
export const FieldLabelRow = ({ name, label, labelRight, tooltip }: IFieldLabelRowProps) => (
	<div className='flex items-center justify-between gap-3'>
		{tooltip ? (
			<Tooltip>
				<TooltipTrigger>
					<span className='flex flex-row items-center gap-1'>
						<FieldLabel htmlFor={name}>{label}</FieldLabel>
						<Info className='size-4 text-muted' />
					</span>
				</TooltipTrigger>
				<TooltipContent>{tooltip}</TooltipContent>
			</Tooltip>
		) : (
			<FieldLabel htmlFor={name}>{label}</FieldLabel>
		)}
		{labelRight && <div className='text-xs text-muted'>{labelRight}</div>}
	</div>
);
