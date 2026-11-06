import type { Meta, StoryObj } from '@storybook/react-vite';
import { PokemonSprite } from './PokemonSprite';

const meta = {
	title: 'Pokémon/PokemonSprite',
	component: PokemonSprite,
	args: { spriteId: 'incineroar', name: 'Incineroar', size: 64 },
	argTypes: { spriteStyle: { control: 'select', options: ['pixel', 'home'] } },
} satisfies Meta<typeof PokemonSprite>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The only full-colour element of the UI. */
export const Pixel: Story = {};
export const Home: Story = { args: { spriteStyle: 'home' } };

/** Forms and Mega forms have sprite ids of their own. */
export const MegaForm: Story = { args: { spriteId: 'charizard-megay', name: 'Charizard-Mega-Y' } };
