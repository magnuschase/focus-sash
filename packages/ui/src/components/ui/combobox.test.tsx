import { fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Combobox } from './combobox';
import { MultiCombobox } from './multi-combobox';

const OPTIONS = [
	{ value: 'incineroar', label: 'Incineroar' },
	{ value: 'kingambit', label: 'Kingambit' },
	{ value: 'sneasler', label: 'Sneasler' },
];

const open = () => fireEvent.click(screen.getByTestId('trigger'));
const listbox = () => within(screen.getByRole('listbox'));

describe('Combobox', () => {
	it('filters the options by what is typed and picks one', () => {
		const onChange = vi.fn();
		render(<Combobox options={OPTIONS} onChange={onChange} data-testid='trigger' />);

		open();
		fireEvent.change(screen.getByPlaceholderText('Search…'), { target: { value: 'king' } });
		expect(listbox().queryByText('Incineroar')).not.toBeInTheDocument();
		fireEvent.click(listbox().getByText('Kingambit'));

		expect(onChange).toHaveBeenCalledWith('kingambit');
		expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
	});

	it('shows the selected option and clears it', () => {
		const onChange = vi.fn();
		render(
			<Combobox
				options={OPTIONS}
				value='sneasler'
				onChange={onChange}
				clearable
				data-testid='trigger'
			/>
		);

		expect(screen.getByTestId('trigger')).toHaveTextContent('Sneasler');
		fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
		expect(onChange).toHaveBeenCalledWith(undefined);
	});

	it('leaves filtering to the server when it searches there', () => {
		const onSearchChange = vi.fn();
		render(
			<Combobox
				options={OPTIONS}
				onChange={vi.fn()}
				onSearchChange={onSearchChange}
				data-testid='trigger'
			/>
		);

		open();
		fireEvent.change(screen.getByPlaceholderText('Search…'), { target: { value: 'zzz' } });

		expect(onSearchChange).toHaveBeenLastCalledWith('zzz');
		expect(listbox().getByText('Incineroar')).toBeInTheDocument();
	});
});

describe('MultiCombobox', () => {
	const Picker = ({ max }: { max?: number }) => {
		const [value, setValue] = useState<string[]>([]);
		return (
			<>
				<MultiCombobox
					options={OPTIONS}
					value={value}
					onChange={setValue}
					max={max}
					data-testid='trigger'
				/>
				<output>{value.join(',')}</output>
			</>
		);
	};

	it('keeps the picks in order and stops at the most allowed', () => {
		render(<Picker max={2} />);

		open();
		fireEvent.click(listbox().getByText('Sneasler'));
		fireEvent.click(listbox().getByText('Incineroar'));

		expect(screen.getByRole('status')).toHaveTextContent('sneasler,incineroar');
		expect(listbox().getByRole('option', { name: 'Kingambit' })).toHaveAttribute(
			'aria-disabled',
			'true'
		);
		fireEvent.click(listbox().getByText('Sneasler'));
		expect(screen.getByRole('status')).toHaveTextContent(/^incineroar$/);
	});

	it('offers to create an option from the search text when none is called that', () => {
		const onCreate = vi.fn();
		render(
			<MultiCombobox
				options={OPTIONS}
				value={[]}
				onChange={vi.fn()}
				onCreate={onCreate}
				createLabel={(label) => `Add tag "${label}"`}
				data-testid='trigger'
			/>
		);

		open();
		fireEvent.change(screen.getByPlaceholderText('Search…'), { target: { value: 'sneasler' } });
		expect(screen.queryByText(/Add tag/)).not.toBeInTheDocument();
		fireEvent.change(screen.getByPlaceholderText('Search…'), { target: { value: 'Rain ' } });
		fireEvent.click(listbox().getByText('Add tag "Rain"'));
		expect(onCreate).toHaveBeenCalledWith('Rain');
	});

	it('shows the selected options in the box as rendered, or the placeholder without any', () => {
		const renderValue = (selected: Array<{ label: string }>) =>
			selected.map((option) => option.label.slice(0, 3)).join('+');
		const { rerender } = render(
			<MultiCombobox
				options={OPTIONS}
				value={[]}
				onChange={vi.fn()}
				placeholder='Any Pokémon'
				renderValue={renderValue}
				data-testid='trigger'
			/>
		);
		expect(screen.getByTestId('trigger')).toHaveTextContent('Any Pokémon');

		rerender(
			<MultiCombobox
				options={OPTIONS}
				value={['kingambit', 'incineroar']}
				onChange={vi.fn()}
				placeholder='Any Pokémon'
				renderValue={renderValue}
				data-testid='trigger'
			/>
		);
		expect(screen.getByTestId('trigger')).toHaveTextContent('Kin+Inc');
	});

	it('clears every pick at once with the button in place of its chevron', () => {
		render(<Picker />);
		expect(screen.queryByRole('button', { name: 'Clear' })).not.toBeInTheDocument();

		open();
		fireEvent.click(listbox().getByText('Sneasler'));
		fireEvent.click(listbox().getByText('Kingambit'));
		fireEvent.click(screen.getByRole('button', { name: 'Clear' }));

		expect(screen.getByRole('status')).toBeEmptyDOMElement();
		expect(screen.queryByRole('button', { name: 'Clear' })).not.toBeInTheDocument();
	});
});
