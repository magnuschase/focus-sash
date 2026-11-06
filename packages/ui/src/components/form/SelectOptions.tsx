import type { ReactNode } from 'react';
import { SelectGroup, SelectItem, SelectLabel } from '../ui/select';
import type { ComboGroup, ComboOption } from '../ui/option.type';

interface ISelectOptionsProps {
	groups?: ComboGroup[];
	options?: ComboOption[];
	/** How an option shows, in the list and once chosen; its label by default. */
	renderOption?: (option: ComboOption) => ReactNode;
}

/** Renders either grouped or flat options; shared by SelectFormField and SelectFormFieldRHF. */
export const SelectOptions = ({
	groups,
	options,
	renderOption = (option) => option.label,
}: ISelectOptionsProps) =>
	groups?.length
		? groups.map((group) => (
				<SelectGroup key={group.heading}>
					<SelectLabel>{group.heading}</SelectLabel>
					{group.options.map((option) => (
						<SelectItem key={option.value} value={option.value} disabled={option.disabled}>
							{renderOption(option)}
						</SelectItem>
					))}
				</SelectGroup>
			))
		: options?.map((option) => (
				<SelectItem key={option.value} value={option.value} disabled={option.disabled}>
					{renderOption(option)}
				</SelectItem>
			));
