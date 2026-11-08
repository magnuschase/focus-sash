'use client';

import { CheckIcon, XIcon } from 'lucide-react';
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
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from './popover';
import { Spinner } from './spinner';

/** The box of the single combobox, holding its value and clear button: looks like an input. */
export const comboboxShellClassName = cn(
	'flex w-full min-w-0 items-center gap-1.5 rounded-lg border border-border bg-background px-3.5 font-mono text-sm text-foreground shadow-xs transition-[color,box-shadow]',
	'hover:bg-surface-raised focus-within:border-accent focus-within:ring-[3px] focus-within:ring-accent/25',
	'data-[size=sm]:px-2.5'
);

/** The trigger of the multiple combobox: looks like a select. */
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
	/** Needed inside a dialog, whose scroll lock would keep the list from scrolling otherwise. */
	modal?: boolean;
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
		/** How the chosen option shows in the box, when shorter than in the list. */
		renderValue?: (option: ComboOption) => ReactNode;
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
	before,
}: ComboboxOptionsProps & {
	isLoading: boolean;
	emptyLabel: string;
	item: (option: ComboOption) => ReactNode;
	/** Shown above the options, e.g. an item creating a new one. */
	before?: ReactNode;
}) => (
	<CommandList>
		{before}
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

/** An input that picks from a list with a search field, e.g. a Pokémon out of the whole dex. */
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
	renderValue,
	size = 'default',
	multiline = false,
	modal = false,
	onBlur,
	'data-testid': dataTestId,
}: ComboboxProps) => {
	const [open, setOpen] = useState(false);
	const listId = useId();
	const [search, setSearch] = useState('');
	const list = (groups ? { groups } : { options }) as ComboboxOptionsProps;
	const selected = allComboOptions(list).find((option) => option.value === value);
	const show = renderOption ?? ((option: ComboOption) => option.label);
	const showValue = renderValue ?? show;
	const changeSearch = (next: string) => {
		setSearch(next);
		onSearchChange?.(next);
	};

	return (
		<Popover
			modal={modal}
			open={open}
			onOpenChange={(next) => {
				setOpen(next);
				if (!next) {
					changeSearch('');
					onBlur?.();
				}
			}}
		>
			{/* One box for the value and its clear button: the list opens under the whole box. */}
			<PopoverAnchor asChild>
				<div
					data-slot='combobox'
					data-size={size}
					className={cn(
						comboboxShellClassName,
						multiline ? 'min-h-10 data-[size=sm]:min-h-8' : 'h-10 data-[size=sm]:h-8',
						invalid && 'border-danger ring-danger/20',
						disabled && 'pointer-events-none opacity-50',
						className
					)}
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
							disabled={disabled}
							data-testid={dataTestId}
							className='flex min-w-0 flex-1 items-center self-stretch text-left outline-none'
						>
							<span
								className={cn(
									'flex min-w-0 items-center gap-2',
									multiline ? 'py-1.5 break-words whitespace-normal' : 'truncate',
									!selected && 'text-subtle'
								)}
							>
								{selected ? showValue(selected) : placeholder}
							</span>
						</button>
					</PopoverTrigger>
					{clearable && selected && !disabled && (
						<button
							type='button'
							aria-label='Clear'
							className='shrink-0 rounded p-0.5 text-muted hover:text-foreground'
							onClick={() => onChange(undefined)}
						>
							<XIcon aria-hidden className='size-3.5' />
						</button>
					)}
				</div>
			</PopoverAnchor>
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
	);
};
