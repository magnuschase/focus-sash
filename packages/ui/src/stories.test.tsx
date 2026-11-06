/// <reference types="vite/client" />
import { composeStories, setProjectAnnotations } from '@storybook/react-vite';
import { render } from '@testing-library/react';
import type { ComponentType } from 'react';
import { describe, expect, it } from 'vitest';
import preview from '../.storybook/preview';

type StoryModule = Parameters<typeof composeStories>[0];

setProjectAnnotations(preview);

const modules = import.meta.glob<StoryModule>('./**/*.stories.tsx', { eager: true });

// Every story renders without throwing, so a component change that breaks one fails the tests.
describe.each(Object.entries(modules))('%s', (_path, module) => {
	// Typed loosely by the glob: each export is a story component taking its args as props.
	const stories = composeStories(module) as Record<string, ComponentType>;
	it.each(Object.entries(stories))('renders %s', (_name, Story) => {
		const { container } = render(<Story />);
		expect(container).not.toBeEmptyDOMElement();
	});
});
