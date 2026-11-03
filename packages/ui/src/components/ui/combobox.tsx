'use client';

import { CheckIcon, ChevronsUpDownIcon, XIcon } from 'lucide-react';
import { useId, useState, type ReactNode } from 'react';
import { cn } from '../../lib/cn';
import {
	Command,
	CommandEmpty,
	CommandGroup,
	CommandInput,
	CommandItem,
	CommandList,
} from './command';
import type { ComboGroup, ComboOption } from './option.type';
import { Popover, PopoverContent, PopoverTrigger } from './popover';
import { Spinner } from './spinner';

/** The trigger of the combobox inputs: looks like a select. */
export const comboboxTriggerClassName = cn(
	'flex h-10 w-full min-w-0 items-center justify-between gap-2 rounded-lg border border-border bg-background px-3.5 py-2 text-left font-mono text-sm text-foreground shadow-xs transition-[color,box-shadow] outline-none',
	'hover:bg-surface-raised focus-visible:border-accent focus-visible:ring-[3px] focus-visible:ring-accent/25',
	'aria-invalid:border-danger aria-invalid:ring-danger/20 disabled:cursor-not-allowed disabled:opacity-50',
	'data-[size=sm]:h-8 data-[size=sm]:px-2.5 [&_svg]:pointer-events-none [&_svg]:shrink-0'
);

/** Props shared by the single and multiple combobox. */
export interface IComboboxCommonProps {
	id?: string;
	/** For a field without a visible label, e.g. a cell of a table. */
	'aria-label'?: string;
	placeholder?: string;
	/** Shown when nothing matches the search. */
	emptyLabel?: string;
	disabled?: boolean;
	invalid?: boolean;
	className?: string;
	searchable?: boolean;
	searchPlaceholder?: string;
	contentClassName?: string;
	isLoading?: boolean;
	/**
	 * For options searched on the server: called with the typed text, and the options are shown as
	 * given instead of being filtered here.
	 */
	onSearchChange?: (search: string) => void;
	/** e.g. a sprite next to the name; the trigger shows the selected option the same way. */
	renderOption?: (option: ComboOption) => ReactNode;
	size?: 'sm' | 'default';
	/** Long values wrap onto more lines instead of being cut off, e.g. in a narrow table cell. */
	multiline?: boolean;
	onBlur?: () => void;
	'data-testid'?: string;
}

export type ComboboxOptionsProps =
	{ options: ComboOption[]; groups?: never } | { groups: ComboGroup[]; options?: never };

export type ComboboxProps = IComboboxCommonProps &
	ComboboxOptionsProps & {
		value?: string;
		onChange: (value: string | undefined) => void;
		/** Offers to clear the value; picking the selected option again clears it too. */
		clearable?: boolean;
	};

/** Every option, grouped or not. */
export const allComboOptions = ({ options, groups }: ComboboxOptionsProps) =>
	groups ? groups.flatMap((group) => group.options) : options;

/**
 * The options of a combobox's list: grouped or flat, with a spinner while a search loads and
 * `emptyLabel` when nothing matches.
 */
export const ComboboxList = ({
	options,
	groups,
	isLoading,
	emptyLabel,
	item,
}: ComboboxOptionsProps & {
	isLoading: boolean;
	emptyLabel: string;
	item: (option: ComboOption) => ReactNode;
}) => (
	<CommandList>
		{isLoading ? (
			<div className='flex justify-center py-6'>
				<Spinner />
			</div>
		) : (
			<CommandEmpty>{emptyLabel}</CommandEmpty>
		)}
		{groups ? (
			groups.map((group) => (
				<CommandGroup key={group.heading} heading={group.heading}>
					{group.options.map(item)}
				</CommandGroup>
			))
		) : (
			<CommandGroup>{options.map(item)}</CommandGroup>
		)}
	</CommandList>
);

/** A select with a search field, e.g. for a Pokémon out of the whole dex. */
export const Combobox = ({
	id,
	'aria-label': ariaLabel,
	options,
	groups,
	value,
	onChange,
	placeholder = 'Select…',
	emptyLabel = 'No results',
	disabled = false,
	invalid = false,
	className,
	searchable = true,
	searchPlaceholder = 'Search…',
	contentClassName,
	clearable = false,
	isLoading = false,
	onSearchChange,
	renderOption,
	size = 'default',
	multiline = false,
	onBlur,
	'data-testid': dataTestId,
}: ComboboxProps) => {
	const [open, setOpen] = useState(false);
	const listId = useId();
	const [search, setSearch] = useState('');
	const list = (groups ? { groups } : { options }) as ComboboxOptionsProps;
	const selected = allComboOptions(list).find((option) => option.value === value);
	const show = renderOption ?? ((option: ComboOption) => option.label);
	const changeSearch = (next: string) => {
		setSearch(next);
		onSearchChange?.(next);
	};

	return (
		<div className='relative w-full min-w-0'>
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
							clearable && selected && (size === 'sm' ? 'pr-13' : 'pr-16'),
							multiline && 'h-auto min-h-10 py-1.5 data-[size=sm]:h-auto data-[size=sm]:min-h-8',
							className
						)}
					>
						<span
							className={cn(
								'flex min-w-0 items-center gap-2',
								multiline ? 'break-words whitespace-normal' : 'truncate',
								!selected && 'text-subtle'
							)}
						>
							{selected ? show(selected) : placeholder}
						</span>
						<ChevronsUpDownIcon aria-hidden className='size-4 text-muted' />
					</button>
				</PopoverTrigger>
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
							item={(option) => (
								<CommandItem
									key={option.value}
									value={option.value}
									keywords={[option.label]}
									disabled={option.disabled}
									onSelect={() => {
										onChange(clearable && option.value === value ? undefined : option.value);
										setOpen(false);
										changeSearch('');
									}}
								>
									<CheckIcon
										aria-hidden
										className={cn(option.value === value ? 'opacity-100' : 'opacity-0')}
									/>
									{show(option)}
								</CommandItem>
							)}
						/>
					</Command>
				</PopoverContent>
			</Popover>
			{clearable && selected && !disabled && (
				<button
					type='button'
					aria-label='Clear'
					className={cn(
						'absolute top-1/2 -translate-y-1/2 rounded p-0.5 text-muted hover:text-foreground',
						size === 'sm' ? 'right-7' : 'right-9'
					)}
					onClick={() => onChange(undefined)}
				>
					<XIcon aria-hidden className='size-4' />
				</button>
			)}
		</div>
	);
};
