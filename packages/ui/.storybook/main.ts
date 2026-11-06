import tailwindcss from '@tailwindcss/vite';
import type { StorybookConfig } from '@storybook/react-vite';

const config: StorybookConfig = {
	stories: ['../src/**/*.stories.tsx'],
	addons: ['@storybook/addon-docs', '@storybook/addon-a11y'],
	framework: '@storybook/react-vite',
	core: { disableTelemetry: true },
	viteFinal: (viteConfig) => {
		const onwarn = viteConfig.build?.rolldownOptions?.onwarn;
		return {
			...viteConfig,
			// The app builds Tailwind with PostCSS; Storybook runs on Vite, so it takes Tailwind's plugin.
			plugins: [...(viteConfig.plugins ?? []), tailwindcss()],
			build: {
				...viteConfig.build,
				rolldownOptions: {
					...viteConfig.build?.rolldownOptions,
					// Radix marks its modules "use client" for Next; bundled here, the directive means nothing.
					onwarn: (warning, warn) => {
						if (warning.code === 'MODULE_LEVEL_DIRECTIVE') {
							return;
						}
						if (onwarn) {
							onwarn(warning, warn);
						} else {
							warn(warning);
						}
					},
				},
			},
		};
	},
};

export default config;
