import { defineConfig } from 'eslint/config';
import nextPlugin from '@next/eslint-plugin-next';
import { createReactConfig } from './react.mjs';

/** React preset + Next.js rules (equivalent of `next/core-web-vitals`). */
export const createNextConfig = (tsconfigRootDir) =>
	defineConfig([
		...createReactConfig(tsconfigRootDir),
		{
			files: ['**/*.{ts,tsx,js,jsx,mjs}'],
			plugins: {
				'@next/next': nextPlugin,
			},
			rules: {
				...nextPlugin.configs.recommended.rules,
				...nextPlugin.configs['core-web-vitals'].rules,
				'@next/next/no-img-element': 'off',
			},
		},
	]);

export default createNextConfig;
