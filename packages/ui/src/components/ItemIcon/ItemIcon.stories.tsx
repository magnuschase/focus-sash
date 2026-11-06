import type { Meta, StoryObj } from '@storybook/react-vite';
import { ItemIcon } from './ItemIcon';

const meta = {
	title: 'Pokémon/ItemIcon',
	component: ItemIcon,
	args: { spriteNum: 242, name: 'Leftovers', size: 24 },
} satisfies Meta<typeof ItemIcon>;

export default meta;
type Story = StoryObj<typeof meta>;

/** An item's icon from Showdown's item sheet, by its index there. */
export const Leftovers: Story = {};
export const Large: Story = { args: { size: 48 } };
