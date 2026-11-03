import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { NumberInput } from './number-input';
import { TagInput } from './tag-input';

describe('NumberInput', () => {
	const Field = ({ onChange }: { onChange: (value: number | null) => void }) => {
		const [value, setValue] = useState<number | null>(null);
		return (
			<NumberInput
				aria-label='Mega turn'
				value={value}
				min={1}
				max={20}
				onChange={(next) => {
					setValue(next);
					onChange(next);
				}}
			/>
		);
	};

	it('passes on numbers in range only, and keeps to the range when it loses focus', () => {
		const onChange = vi.fn();
		render(<Field onChange={onChange} />);
		const input = screen.getByRole('textbox', { name: 'Mega turn' });

		fireEvent.change(input, { target: { value: '3' } });
		expect(onChange).toHaveBeenLastCalledWith(3);
		fireEvent.change(input, { target: { value: '30' } });
		expect(onChange).toHaveBeenCalledTimes(1);
		expect(input).toHaveAttribute('aria-invalid', 'true');
		fireEvent.blur(input);
		expect(onChange).toHaveBeenLastCalledWith(20);
		expect(input).toHaveValue('20');

		fireEvent.change(input, { target: { value: 'abc' } });
		expect(input).toHaveValue('20');
		fireEvent.change(input, { target: { value: '' } });
		expect(onChange).toHaveBeenLastCalledWith(null);
	});

	it('steps with the buttons and the arrow keys, starting from the minimum', () => {
		const onChange = vi.fn();
		render(<Field onChange={onChange} />);

		fireEvent.click(screen.getByRole('button', { name: 'Increase' }));
		expect(onChange).toHaveBeenLastCalledWith(2);
		fireEvent.keyDown(screen.getByRole('textbox'), { key: 'ArrowDown' });
		expect(onChange).toHaveBeenLastCalledWith(1);
		expect(screen.getByRole('button', { name: 'Decrease' })).toBeDisabled();
	});
});

describe('TagInput', () => {
	const Tags = () => {
		const [value, setValue] = useState(['Rain']);
		return <TagInput aria-label='Tags' value={value} onChange={setValue} />;
	};

	it('adds on Enter or a comma, once per tag, and removes the last on Backspace', () => {
		render(<Tags />);
		const input = screen.getByRole('textbox', { name: 'Tags' });

		fireEvent.change(input, { target: { value: 'Trick Room' } });
		fireEvent.keyDown(input, { key: 'Enter' });
		fireEvent.change(input, { target: { value: 'rain,' } });
		fireEvent.change(input, { target: { value: 'Tailwind,' } });

		const tags = () =>
			screen.getAllByRole('button').map((button) => button.getAttribute('aria-label'));
		expect(tags()).toEqual(['Remove Rain', 'Remove Trick Room', 'Remove Tailwind']);
		fireEvent.keyDown(input, { key: 'Backspace' });
		expect(tags()).toEqual(['Remove Rain', 'Remove Trick Room']);
		fireEvent.click(screen.getByRole('button', { name: 'Remove Rain' }));
		expect(tags()).toEqual(['Remove Trick Room']);
	});
});
