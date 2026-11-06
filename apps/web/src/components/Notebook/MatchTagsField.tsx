'use client';

import {
	ARCHETYPE_TAG_SOURCE,
	type Archetype,
	type MatchDetail,
	type PaletteColor,
} from '@focus-sash/contracts';
import { useArchetypes, useSetMatchTags } from '@focus-sash/hooks';
import { FormFieldWrapper, MultiCombobox, toast } from '@focus-sash/ui';
import Link from 'next/link';
import { ColorDot } from '../Palette/ColorDot';

/** "Manage archetypes" beside the field's label. */
const manageLink = (
	<Link href='/archetypes' className='text-link hover:underline'>
		Manage archetypes
	</Link>
);

/** Each archetype's colour by its id, to show its option and pill with it. */
const colorsOf = (archetypes: Archetype[] | undefined) =>
	new Map((archetypes ?? []).map((archetype) => [archetype.id, archetype.color]));

/** An archetype option, or its pill, with the archetype's colour. */
const ArchetypeOption = ({ label, color }: { label: string; color: PaletteColor | null }) => (
	<span className='flex min-w-0 items-center gap-2'>
		<ColorDot color={color} />
		{label}
	</span>
);

/**
 * The tags of a new note, kept until it is saved: archetypes of the format and new tags typed in
 * (`names`), given by hand only.
 */
export const NewMatchTagsField = ({
	formatId,
	value,
	onChange,
}: {
	formatId: string | undefined;
	value: { archetypeIds: string[]; names: string[] };
	onChange: (value: { archetypeIds: string[]; names: string[] }) => void;
}) => {
	const { data: archetypes } = useArchetypes({ formatId, page: 1, pageSize: 100 });
	const colors = colorsOf(archetypes?.items);
	const named = (name: string) => `name:${name}`;

	return (
		<FormFieldWrapper
			name='matchTags'
			label='Tags'
			labelRight={manageLink}
			description='Type a new tag or pick an archetype; when you save, every archetype the opponent team fits is added too.'
			error={null}
		>
			<MultiCombobox
				id='matchTags'
				options={[
					...(archetypes?.items ?? []).map((archetype) => ({
						value: archetype.id,
						label: archetype.name,
					})),
					...value.names.map((name) => ({ value: named(name), label: name })),
				]}
				value={[...value.archetypeIds, ...value.names.map(named)]}
				onChange={(values) =>
					onChange({
						archetypeIds: values.filter((entry) => !entry.startsWith('name:')),
						names: values.flatMap((entry) => (entry.startsWith('name:') ? [entry.slice(5)] : [])),
					})
				}
				onCreate={(name) => onChange({ ...value, names: [...value.names, name] })}
				createLabel={(name) => `Add tag "${name}"`}
				placeholder='Add a tag'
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

/**
 * The match's tags, changed right away (they are not part of the notes' versions): archetypes of
 * the format, or a new tag typed in. The automatic ones come from the archetypes its opponent team
 * fits; one taken off stays off.
 */
export const MatchTagsField = ({ match }: { match: MatchDetail }) => {
	const { data: archetypes } = useArchetypes({ formatId: match.formatId, page: 1, pageSize: 100 });
	const colors = colorsOf(archetypes?.items);
	const setTags = useSetMatchTags();
	const automatic = match.tags.filter((tag) => tag.assignedBy === ARCHETYPE_TAG_SOURCE.Auto);
	const current = match.tags.map((tag) => tag.archetypeId);
	const save = (archetypeIds: string[], names: string[] = []) =>
		setTags.mutate(
			{ matchId: match.id, archetypeIds, names },
			{ onSuccess: () => toast.success('Tags saved') }
		);

	return (
		<FormFieldWrapper
			name='matchTags'
			label='Tags'
			labelRight={manageLink}
			description={
				automatic.length
					? `Tagged automatically: ${automatic.map((tag) => tag.name).join(', ')}. Your changes stick.`
					: 'Type a new tag or pick an archetype. Archetypes the opponent team fits are added automatically; your changes stick.'
			}
			error={null}
		>
			<MultiCombobox
				id='matchTags'
				options={(archetypes?.items ?? []).map((archetype) => ({
					value: archetype.id,
					label: archetype.name,
				}))}
				value={current}
				onChange={(archetypeIds) => save(archetypeIds)}
				onCreate={(name) => save(current, [name])}
				createLabel={(name) => `Add tag "${name}"`}
				placeholder='Add a tag'
				disabled={setTags.isPending}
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
