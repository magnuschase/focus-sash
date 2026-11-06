import type { Meta, StoryObj } from '@storybook/react-vite';
import { TypeBadge } from './TypeBadge';
import { TYPE_ICONS } from './typeIcons';

const meta = {
	title: 'Pokémon/TypeBadge',
	component: TypeBadge,
	args: { type: 'Steel' },
	argTypes: { type: { control: 'select', options: [...Object.keys(TYPE_ICONS), '???'] } },
} satisfies Meta<typeof TypeBadge>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Tinted with the type colour, never filled with it. */
export const Steel: Story = {};

/** A name it has no icon for: a plain badge. */
export const Unknown: Story = { args: { type: '???' } };

export const EveryType: Story = {
	render: () => (
		<span className='flex max-w-xl flex-wrap gap-2'>
			{Object.keys(TYPE_ICONS).map((type) => (
				<TypeBadge key={type} type={type} />
			))}
		</span>
	),
};
