'use client';

import { Toaster as SonnerToaster } from 'sonner';

/** Re-exported so apps show toasts through the same sonner instance as the Toaster. */
export { toast } from 'sonner';

export const Toaster = () => (
	<SonnerToaster
		theme='dark'
		position='top-right'
		toastOptions={{
			classNames: {
				toast: '!bg-surface-raised !border-border !text-foreground !font-mono',
				// Keep line breaks in multi-line messages (e.g. one validation error per line).
				title: '!whitespace-pre-line',
				description: '!text-muted',
			},
		}}
	/>
);
