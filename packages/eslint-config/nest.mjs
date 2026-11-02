import { defineConfig } from 'eslint/config';
import { createNodeConfig } from './node.mjs';

/**
 * Node preset + the few exceptions NestJS needs: Nest is class-based (controllers, providers, modules),
 * so this is the one place where classes replace arrow functions.
 */
export const createNestConfig = (tsconfigRootDir) =>
	defineConfig([
		...createNodeConfig(tsconfigRootDir),
		{
			files: ['**/*.ts'],
			rules: {
				'class-methods-use-this': 'off',
				'no-useless-constructor': 'off',
				'@typescript-eslint/no-useless-constructor': 'off',
				'@typescript-eslint/no-empty-function': ['warn', { allow: ['constructors'] }],
				'@typescript-eslint/no-extraneous-class': 'off',
				'max-classes-per-file': 'off',
			},
		},
	]);

export default createNestConfig;
