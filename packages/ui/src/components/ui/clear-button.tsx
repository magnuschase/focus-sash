import { XIcon } from 'lucide-react';

/**
 * Clears a dropdown in one click, in place of its chevron at the right end of the box (which is
 * `relative`, its trigger padded on the right to leave room for it).
 */
export const ClearButton = ({
	size = 'default',
	label = 'Clear',
	onClick,
}: {
	size?: 'sm' | 'default';
	label?: string;
	onClick: () => void;
}) => (
	<button
		type='button'
		aria-label={label}
		data-size={size}
		className='absolute top-1/2 right-3 -translate-y-1/2 rounded p-0.5 text-muted transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-accent/25 focus-visible:outline-none data-[size=sm]:right-1.5'
		onClick={onClick}
	>
		<XIcon aria-hidden className='size-4' />
	</button>
);
