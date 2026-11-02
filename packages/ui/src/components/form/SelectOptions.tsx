import { SelectGroup, SelectItem, SelectLabel } from '../ui/select';
import type { ComboGroup, ComboOption } from '../ui/option.type';

interface ISelectOptionsProps {
	groups?: ComboGroup[];
	options?: ComboOption[];
}

/** Renders either grouped or flat options; shared by SelectFormField and SelectFormFieldRHF. */
export const SelectOptions = ({ groups, options }: ISelectOptionsProps) =>
	groups?.length
		? groups.map((group) => (
				<SelectGroup key={group.heading}>
					<SelectLabel>{group.heading}</SelectLabel>
					{group.options.map((option) => (
						<SelectItem key={option.value} value={option.value} disabled={option.disabled}>
							{option.label}
						</SelectItem>
					))}
				</SelectGroup>
			))
		: options?.map((option) => (
				<SelectItem key={option.value} value={option.value} disabled={option.disabled}>
					{option.label}
				</SelectItem>
			));
