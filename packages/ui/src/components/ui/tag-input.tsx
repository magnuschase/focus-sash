'use client';

import { XIcon } from 'lucide-react';
import { useId, useState, type ComponentProps } from 'react';
import { cn } from '../../lib/cn';

export type TagInputProps = Omit<ComponentProps<'input'>, 'value' | 'onChange' | 'list'> & {
	value: string[];
	onChange: (value: string[]) => void;
	/** Offered while typing (e.g. tags used before); any other text is a tag too. */
	suggestions?: string[];
	invalid?: boolean;
};

/**
 * Free-text tags: Enter or a comma adds what was typed, Backspace in the empty field removes the last
 * tag. Suggestions come up as the browser's own autocomplete.
 */
export const TagInput = ({
	value,
	onChange,
	suggestions = [],
	placeholder = 'Add a tag…',
	disabled,
	invalid = false,
	className,
	...props
}: TagInputProps) => {
	const [text, setText] = useState('');
	const listId = useId();
	const has = (tag: string) => value.some((current) => current.toLowerCase() === tag.toLowerCase());
	const add = (raw: string) => {
		const tag = raw.trim();
		if (tag && !has(tag)) {
			onChange([...value, tag]);
		}
		setText('');
	};
	const remove = (tag: string) => onChange(value.filter((current) => current !== tag));
	const offered = suggestions.filter((suggestion) => !has(suggestion));

	return (
		<div
			aria-disabled={disabled}
			className={cn(
				'flex min-h-10 w-full min-w-0 flex-wrap items-center gap-1.5 rounded-lg border border-border bg-background px-2 py-1.5 font-mono text-sm shadow-xs transition-[color,box-shadow]',
				'focus-within:border-accent focus-within:ring-[3px] focus-within:ring-accent/25',
				invalid && 'border-danger ring-danger/20',
				disabled && 'pointer-events-none opacity-50',
				className
			)}
		>
			{value.map((tag) => (
				<span
					key={tag}
					className='inline-flex items-center gap-1 rounded-md bg-surface-raised px-2 py-0.5 text-xs'
				>
					{tag}
					<button
						type='button'
						aria-label={`Remove ${tag}`}
						className='text-muted hover:text-danger'
						onClick={() => remove(tag)}
					>
						<XIcon aria-hidden className='size-3' />
					</button>
				</span>
			))}
			<input
				list={offered.length ? listId : undefined}
				value={text}
				disabled={disabled}
				aria-invalid={invalid || undefined}
				placeholder={value.length ? undefined : placeholder}
				className='min-w-24 flex-1 bg-transparent px-1 py-0.5 text-foreground outline-none placeholder:text-subtle'
				onChange={(event) => {
					const next = event.target.value;
					// Picking one of the browser's suggestions adds it at once.
					const native = event.nativeEvent as InputEvent;
					if (native.inputType === 'insertReplacementText' && offered.includes(next)) {
						add(next);
					} else if (next.endsWith(',')) {
						add(next.slice(0, -1));
					} else {
						setText(next);
					}
				}}
				onKeyDown={(event) => {
					if (event.key === 'Enter') {
						event.preventDefault();
						add(text);
					} else if (event.key === 'Backspace' && !text && value.length) {
						remove(value[value.length - 1] ?? '');
					}
				}}
				{...props}
			/>
			{offered.length > 0 && (
				<datalist id={listId}>
					{offered.map((suggestion) => (
						<option key={suggestion} value={suggestion} aria-label={suggestion} />
					))}
				</datalist>
			)}
		</div>
	);
};
