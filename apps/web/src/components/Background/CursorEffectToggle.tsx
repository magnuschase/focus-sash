'use client';

import { Label, Switch } from '@focus-sash/ui';
import { MousePointer2 } from 'lucide-react';
import { useId } from 'react';

/** Bottom right on a desktop: turns the background's response to the mouse on and off. */
export const CursorEffectToggle = ({
	on,
	onChange,
}: {
	on: boolean;
	onChange: (on: boolean) => void;
}) => {
	const id = useId();
	return (
		<div className='fixed right-4 bottom-4 z-30 hidden items-center gap-2 rounded-full border border-border/70 bg-surface/85 py-1.5 pr-2 pl-3 backdrop-blur md:flex'>
			<Label
				htmlFor={id}
				title='The background lights up and moves with the cursor'
				className='cursor-pointer gap-1.5'
			>
				<MousePointer2 aria-hidden className='size-3.5' />
				Cursor effect
			</Label>
			<Switch id={id} size='sm' checked={on} onCheckedChange={onChange} />
		</div>
	);
};
