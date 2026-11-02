import { LoaderCircle } from 'lucide-react';
import { cn } from '../../lib/cn';

export const Spinner = ({ className }: { className?: string }) => (
	<LoaderCircle
		aria-label='Loading'
		className={cn('size-4 animate-spin text-accent-soft', className)}
	/>
);
