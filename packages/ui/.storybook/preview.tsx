import type { Preview } from '@storybook/react-vite';
import './storybook.css';

const preview: Preview = {
	parameters: {
		layout: 'padded',
		// The app is dark only: the body takes the background token.
		backgrounds: { disable: true },
		controls: { expanded: true },
		a11y: { test: 'error' },
	},
	tags: ['autodocs'],
};

export default preview;
