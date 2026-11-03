'use client';

import { useId } from 'react';

/** Selects every card on the page, or clears them when they all are; lines up with the cards' boxes. */
export const SelectPageCheckbox = ({
	checked,
	onChange,
}: {
	checked: boolean;
	onChange: () => void;
}) => {
	const id = useId();
	return (
		<label
			htmlFor={id}
			className='flex cursor-pointer items-center gap-2 self-start border border-transparent px-4 text-xs text-muted select-none'
		>
			<input
				id={id}
				type='checkbox'
				checked={checked}
				onChange={onChange}
				className='size-4 shrink-0 cursor-pointer accent-accent'
			/>
			Select all on this page
		</label>
	);
};
