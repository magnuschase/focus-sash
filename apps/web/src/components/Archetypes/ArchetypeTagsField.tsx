'use client';

import type { PaletteColor } from '@focus-sash/contracts';
import { useArchetypes } from '@focus-sash/hooks';
import { FormFieldWrapper, MultiCombobox } from '@focus-sash/ui';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ColorDot } from '../Palette/ColorDot';

const NAMED = 'name:';

/** An archetype option, or its pill, with the archetype's colour. */
const ArchetypeOption = ({ label, color }: { label: string; color: PaletteColor | null }) => (
	<span className='flex min-w-0 items-center gap-2'>
		<ColorDot color={color} />
		{label}
	</span>
);

/**
 * Tags of an opponent team (a match's or a planned one's): archetypes that apply to the format, and
 * new tags typed in (`names`), which become tags given by hand only. `onChange` gets every tag after
 * a change.
 */
export const ArchetypeTagsField = ({
	id,
	formatId,
	archetypeIds,
	names = [],
	onChange,
	description,
	disabled,
}: {
	id: string;
	formatId: string | undefined;
	archetypeIds: string[];
	/** New tags typed in, not saved yet. */
	names?: string[];
	onChange: (tags: { archetypeIds: string[]; names: string[] }) => void;
	description: ReactNode;
	disabled?: boolean;
}) => {
	const { data: archetypes } = useArchetypes({ formatId, page: 1, pageSize: 100 });
	const colors = new Map(
		(archetypes?.items ?? []).map((archetype) => [archetype.id, archetype.color])
	);

	return (
		<FormFieldWrapper
			name={id}
			label='Tags'
			labelRight={
				<Link href='/archetypes' className='text-link hover:underline'>
					Manage archetypes
				</Link>
			}
			description={description}
			error={null}
		>
			<MultiCombobox
				id={id}
				options={[
					...(archetypes?.items ?? []).map((archetype) => ({
						value: archetype.id,
						label: archetype.name,
					})),
					...names.map((name) => ({ value: `${NAMED}${name}`, label: name })),
				]}
				value={[...archetypeIds, ...names.map((name) => `${NAMED}${name}`)]}
				onChange={(values) =>
					onChange({
						archetypeIds: values.filter((entry) => !entry.startsWith(NAMED)),
						names: values.flatMap((entry) =>
							entry.startsWith(NAMED) ? [entry.slice(NAMED.length)] : []
						),
					})
				}
				onCreate={(name) => onChange({ archetypeIds, names: [...names, name] })}
				createLabel={(name) => `Add tag "${name}"`}
				placeholder='Add a tag'
				disabled={disabled}
				renderOption={(option) => (
					<ArchetypeOption label={option.label} color={colors.get(option.value) ?? null} />
				)}
				showSelectedAsPills
				searchPlaceholder='Search or type a new tag…'
				emptyLabel='Type a name to add it as a tag'
			/>
		</FormFieldWrapper>
	);
};
