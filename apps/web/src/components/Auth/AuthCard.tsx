import { Card } from '@focus-sash/ui';
import type { ReactNode } from 'react';

export const AuthCard = ({ title, children }: { title: string; children: ReactNode }) => (
	<Card className='w-full max-w-md bg-surface/85 backdrop-blur'>
		<h1 className='mb-1 font-sans text-3xl font-semibold tracking-tight'>{title}</h1>
		{children}
	</Card>
);
