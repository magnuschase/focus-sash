'use client';

import { CheckIcon, ChevronsUpDownIcon, PlusIcon, XIcon } from 'lucide-react';
import { useId, useState, type ReactNode } from 'react';
import { cn } from '../../lib/cn';
import { ClearButton } from './clear-button';
import {
	allComboOptions,
	ComboboxList,
	comboboxTriggerClassName,
	type ComboboxOptionsProps,
	type IComboboxCommonProps,
} from './combobox';
import { Command, CommandGroup, CommandInput, CommandItem } from './command';
import type { ComboOption } from './option.type';
import { Popover, PopoverContent, PopoverTrigger } from './popover';

export type MultiComboboxProps = IComboboxCommonProps &
	ComboboxOptionsProps & {
		value?: string[];
		onChange: (value: string[]) => void;
		/** At most this many; the other options are disabled once it is reached. */
		max?: number;
		/** The selected options as removable pills under the field instead of in it. */
		showSelectedAsPills?: boolean;
		/** How the selected options show in the box, e.g. as sprites; their labels by default. */
		renderValue?: (selected: ComboOption[]) => ReactNode;
		/** Offers to create an option from the search text when no option is called that. */
		onCreate?: (label: string) => void;
		/** The create item's text, e.g. `Add tag "${label}"`. */
		createLabel?: (label: string) => string;
	};

/** A combobox picking several options, in the order they were picked. */
export const MultiCombobox = ({
	id,
	'aria-label': ariaLabel,
	options,
	groups,
	value = [],
	onChange,
	placeholder = 'Select…',
	emptyLabel = 'No results',
	disabled = false,
	invalid = false,
	className,
	searchable = true,
	searchPlaceholder = 'Search…',
	contentClassName,
	isLoading = false,
	onSearchChange,
	renderOption,
	size = 'default',
	max,
	showSelectedAsPills = false,
	renderValue,
	onCreate,
	createLabel = (label) => `Create "${label}"`,
	onBlur,
	'data-testid': dataTestId,
}: MultiComboboxProps) => {
	const [open, setOpen] = useState(false);
	const listId = useId();
	const [search, setSearch] = useState('');
	const list = (groups ? { groups } : { options }) as ComboboxOptionsProps;
	const byValue = new Map(allComboOptions(list).map((option) => [option.value, option]));
	const selected = value.map(
		(selectedValue): ComboOption =>
			byValue.get(selectedValue) ?? { value: selectedValue, label: selectedValue }
	);
	const full = max !== undefined && value.length >= max;
	const show = renderOption ?? ((option: ComboOption) => option.label);
	const changeSearch = (next: string) => {
		setSearch(next);
		onSearchChange?.(next);
	};
	const toggle = (optionValue: string) =>
		onChange(
			value.includes(optionValue)
				? value.filter((current) => current !== optionValue)
				: [...value, optionValue]
		);
	const typed = search.trim();
	const creatable =
		onCreate &&
		typed &&
		!full &&
		![...byValue.values()].some((option) => option.label.toLowerCase() === typed.toLowerCase());
	const clearable = value.length > 0 && !disabled;
	const summary =
		selected.length && !showSelectedAsPills
			? selected.map((option) => option.label).join(', ')
			: placeholder;

	return (
		<div className='flex w-full min-w-0 flex-col gap-2'>
			<Popover
				open={open}
				onOpenChange={(next) => {
					setOpen(next);
					if (!next) {
						changeSearch('');
						onBlur?.();
					}
				}}
			>
				{/* The clear button sits next to the trigger, not in it: a button cannot hold another. */}
				<div className='relative w-full min-w-0'>
					<PopoverTrigger asChild>
						<button
							type='button'
							id={id}
							aria-label={ariaLabel}
							role='combobox'
							aria-expanded={open}
							aria-controls={listId}
							aria-invalid={invalid || undefined}
							data-size={size}
							disabled={disabled}
							data-testid={dataTestId}
							className={cn(
								comboboxTriggerClassName,
								clearable && 'pr-9 data-[size=sm]:pr-7',
								className
							)}
						>
							{renderValue && selected.length > 0 && !showSelectedAsPills ? (
								<span className='flex min-w-0 items-center gap-1 overflow-hidden'>
									{renderValue(selected)}
								</span>
							) : (
								<span
									className={cn(
										'min-w-0 truncate',
										(!selected.length || showSelectedAsPills) && 'text-subtle'
									)}
								>
									{summary}
								</span>
							)}
							{!clearable && <ChevronsUpDownIcon aria-hidden className='size-4 text-muted' />}
						</button>
					</PopoverTrigger>
					{clearable && <ClearButton size={size} onClick={() => onChange([])} />}
				</div>
				<PopoverContent
					id={listId}
					align='start'
					className={cn('w-(--radix-popover-trigger-width) min-w-48 p-0', contentClassName)}
				>
					<Command shouldFilter={!onSearchChange}>
						{searchable && (
							<CommandInput
								placeholder={searchPlaceholder}
								value={search}
								onValueChange={changeSearch}
							/>
						)}
						<ComboboxList
							{...list}
							isLoading={isLoading}
							emptyLabel={emptyLabel}
							before={
								creatable && (
									<CommandGroup>
										<CommandItem
											value={`create:${typed}`}
											keywords={[typed]}
											onSelect={() => {
												onCreate(typed);
												changeSearch('');
											}}
										>
											<PlusIcon aria-hidden />
											{createLabel(typed)}
										</CommandItem>
									</CommandGroup>
								)
							}
							item={(option) => {
								const checked = value.includes(option.value);
								return (
									<CommandItem
										key={option.value}
										value={option.value}
										keywords={[option.label]}
										disabled={option.disabled || (full && !checked)}
										onSelect={() => toggle(option.value)}
									>
										<CheckIcon aria-hidden className={cn(checked ? 'opacity-100' : 'opacity-0')} />
										{show(option)}
									</CommandItem>
								);
							}}
						/>
					</Command>
				</PopoverContent>
			</Popover>
			{showSelectedAsPills && selected.length > 0 && (
				<ul className='flex flex-wrap gap-2'>
					{selected.map((option) => (
						<li
							key={option.value}
							className='inline-flex items-center gap-1.5 rounded-md bg-surface-raised px-2 py-1 font-mono text-xs'
						>
							{show(option)}
							<button
								type='button'
								aria-label={`Remove ${option.label}`}
								disabled={disabled}
								className='text-muted hover:text-danger disabled:opacity-40'
								onClick={() => toggle(option.value)}
							>
								<XIcon aria-hidden className='size-3' />
							</button>
						</li>
					))}
				</ul>
			)}
		</div>
	);
};
