import { XIcon } from 'lucide-react';

/** A filter set by a link rather than a field, taken off with its button. */
export const ActiveFilter = ({ label, onRemove }: { label: string; onRemove: () => void }) => (
	<span className='inline-flex items-center gap-1.5 rounded-md bg-surface-raised px-2 py-1 font-mono text-xs'>
		{label}
		<button
			type='button'
			aria-label={`Remove the filter: ${label}`}
			className='text-muted hover:text-foreground'
			onClick={onRemove}
		>
			<XIcon aria-hidden className='size-3' />
		</button>
	</span>
);
