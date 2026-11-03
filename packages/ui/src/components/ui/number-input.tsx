'use client';

import { MinusIcon, PlusIcon } from 'lucide-react';
import { useState, type ComponentProps } from 'react';
import { cn } from '../../lib/cn';

const NUMBER = /^-?\d*\.?\d*$/;

export type NumberInputProps = Omit<ComponentProps<'input'>, 'onChange' | 'value' | 'type'> & {
	value?: number | null;
	/** Null when the field is empty. Values out of range are not passed on while typed. */
	onChange: (value: number | null) => void;
	step?: number;
	min?: number;
	max?: number;
	invalid?: boolean;
};

/** A number field with − and + steppers; arrow keys step too. */
export const NumberInput = ({
	className,
	value = null,
	onChange,
	step = 1,
	min,
	max,
	disabled,
	invalid = false,
	onBlur,
	...props
}: NumberInputProps) => {
	const [text, setText] = useState(value === null ? '' : String(value));
	const [shown, setShown] = useState(value);
	// Follow changes from outside (the steppers, a form reset) unless the text already says so.
	if (value !== shown) {
		setShown(value);
		if (text === '' ? value !== null : Number(text) !== value) {
			setText(value === null ? '' : String(value));
		}
	}
	const clamp = (next: number) => Math.min(max ?? Infinity, Math.max(min ?? -Infinity, next));
	const inRange = (next: number) => next === clamp(next);
	const typed = text === '' || text === '-' ? null : Number(text);
	const outOfRange = typed !== null && !Number.isNaN(typed) && !inRange(typed);
	const set = (next: number | null) => {
		setText(next === null ? '' : String(next));
		onChange(next);
	};
	const stepBy = (direction: 1 | -1) => set(clamp((value ?? min ?? 0) + direction * step));

	return (
		<div
			aria-disabled={disabled}
			className={cn(
				'flex h-10 w-full min-w-0 items-center rounded-lg border border-border bg-background pl-3.5 font-mono text-sm shadow-xs transition-[color,box-shadow]',
				'focus-within:border-accent focus-within:ring-[3px] focus-within:ring-accent/25',
				(invalid || outOfRange) && 'border-danger ring-danger/20',
				disabled && 'pointer-events-none opacity-50',
				className
			)}
		>
			<input
				data-slot='input'
				inputMode={Number.isInteger(step) ? 'numeric' : 'decimal'}
				className='min-w-0 flex-1 bg-transparent text-foreground outline-none placeholder:text-subtle'
				value={text}
				disabled={disabled}
				aria-invalid={invalid || outOfRange || undefined}
				onKeyDown={(event) => {
					if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
						event.preventDefault();
						stepBy(event.key === 'ArrowUp' ? 1 : -1);
					}
				}}
				onChange={(event) => {
					const raw = event.target.value.trim();
					if (!NUMBER.test(raw)) {
						return;
					}
					setText(raw);
					// "", "-" and "4." are on their way to a number: nothing to pass on yet.
					if (raw === '') {
						onChange(null);
					} else if (raw !== '-' && !raw.endsWith('.') && inRange(Number(raw))) {
						onChange(Number(raw));
					}
				}}
				onBlur={(event) => {
					if (typed === null || Number.isNaN(typed)) {
						set(null);
					} else if (!inRange(typed)) {
						set(clamp(typed));
					} else {
						setText(String(typed));
					}
					onBlur?.(event);
				}}
				{...props}
			/>
			<span className='flex h-full items-stretch'>
				<button
					type='button'
					aria-label='Decrease'
					disabled={disabled || (min !== undefined && (value ?? min) <= min)}
					className='px-2.5 text-muted hover:text-foreground disabled:opacity-40'
					onClick={() => stepBy(-1)}
				>
					<MinusIcon aria-hidden className='size-4' />
				</button>
				<span aria-hidden className='my-2 w-px bg-border' />
				<button
					type='button'
					aria-label='Increase'
					disabled={disabled || (max !== undefined && (value ?? min ?? 0) >= max)}
					className='px-2.5 text-muted hover:text-foreground disabled:opacity-40'
					onClick={() => stepBy(1)}
				>
					<PlusIcon aria-hidden className='size-4' />
				</button>
			</span>
		</div>
	);
};
