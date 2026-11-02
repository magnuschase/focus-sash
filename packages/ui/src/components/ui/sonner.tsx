'use client';

import { Toaster as SonnerToaster } from 'sonner';

export const Toaster = () => (
	<SonnerToaster
		theme='dark'
		position='top-right'
		toastOptions={{
			classNames: {
				toast: '!bg-surface-raised !border-border !text-foreground !font-mono',
				description: '!text-muted',
			},
		}}
	/>
);
