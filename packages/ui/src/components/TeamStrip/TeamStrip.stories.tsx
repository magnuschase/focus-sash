import type { Meta, StoryObj } from '@storybook/react-vite';
import { TeamStrip } from './TeamStrip';

const SIX = [
	['incineroar', 'Incineroar'],
	['amoonguss', 'Amoonguss'],
	['basculegion', 'Basculegion'],
	['gholdengo', 'Gholdengo'],
	['garchomp', 'Garchomp'],
	['kingambit', 'Kingambit'],
].map(([spriteId = '', name = '']) => ({ spriteId, name }));

const meta = {
	title: 'Pokémon/TeamStrip',
	component: TeamStrip,
	args: { members: SIX, size: 40 },
} satisfies Meta<typeof TeamStrip>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A team's six in team preview order. */
export const Six: Story = {};
export const Small: Story = { args: { size: 24 } };
