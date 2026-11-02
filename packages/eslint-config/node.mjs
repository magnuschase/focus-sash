import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import { compat, importResolverSettings, typedLanguageOptions } from './compat.mjs';
import { ignores, sharedRules } from './rules.mjs';

/** Preset for Node / framework-agnostic TypeScript packages. */
export const createNodeConfig = (tsconfigRootDir) =>
	defineConfig([
		{
			files: ['**/*.{ts,mts,cts,js,mjs,cjs}'],
			languageOptions: {
				...typedLanguageOptions(tsconfigRootDir),
				globals: {
					...globals.node,
				},
			},
			extends: compat.extends(
				'airbnb-base',
				'airbnb-typescript/base',
				'plugin:@typescript-eslint/recommended',
				'plugin:@typescript-eslint/recommended-requiring-type-checking',
				'plugin:eslint-comments/recommended',
				'plugin:promise/recommended',
				'prettier'
			),
			settings: importResolverSettings(tsconfigRootDir),
			rules: sharedRules,
		},
		globalIgnores(ignores),
	]);

export default createNodeConfig;
