/** The checkbox that selects a card for moving or deleting. */
export const SelectCheckbox = ({
	checked,
	onChange,
	label,
}: {
	checked: boolean;
	onChange: () => void;
	label: string;
}) => (
	<input
		type='checkbox'
		checked={checked}
		onChange={onChange}
		aria-label={label}
		className='size-4 shrink-0 cursor-pointer accent-accent'
	/>
);
