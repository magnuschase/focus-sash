import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import { compat, importResolverSettings, typedLanguageOptions } from './compat.mjs';
import { ignores, reactRules, sharedRules } from './rules.mjs';

/** Preset for React libraries (packages/ui, packages/hooks); the next preset adds the Next.js rules. */
export const createReactConfig = (tsconfigRootDir) =>
	defineConfig([
		{
			files: ['**/*.{ts,tsx,js,jsx,mjs}'],
			languageOptions: {
				...typedLanguageOptions(tsconfigRootDir),
				globals: {
					...globals.browser,
				},
			},
			extends: compat.extends(
				'airbnb',
				'airbnb/hooks',
				'airbnb-typescript',
				'plugin:@typescript-eslint/recommended',
				'plugin:@typescript-eslint/recommended-requiring-type-checking',
				'plugin:eslint-comments/recommended',
				'plugin:promise/recommended',
				'prettier',
				'plugin:@tanstack/eslint-plugin-query/recommended'
			),
			settings: {
				...importResolverSettings(tsconfigRootDir),
				react: {
					version: 'detect',
				},
			},
			rules: {
				...sharedRules,
				...reactRules,
			},
		},
		globalIgnores(ignores),
		{
			files: ['**/__tests__/**/*.[jt]s?(x)', '**/?(*.)+(spec|test).[jt]s?(x)'],
			extends: compat.extends('plugin:testing-library/react', 'plugin:jest-dom/recommended'),
			rules: {
				'testing-library/no-node-access': 'off',
			},
		},
	]);

export default createReactConfig;
