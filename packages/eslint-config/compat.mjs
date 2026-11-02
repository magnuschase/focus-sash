import { dirname } from 'path';
import { fileURLToPath } from 'url';
import { FlatCompat } from '@eslint/eslintrc';
import tsParser from '@typescript-eslint/parser';

// Plugins and shareable configs resolve relative to this package, so consumers only need eslint + this package.
export const compat = new FlatCompat({
	baseDirectory: dirname(fileURLToPath(import.meta.url)),
});

export const typedLanguageOptions = (tsconfigRootDir) => ({
	parser: tsParser,
	ecmaVersion: 'latest',
	sourceType: 'module',
	parserOptions: {
		projectService: {
			// Config files (eslint.config.mjs, *.config.js) live outside the tsconfig `include`.
			allowDefaultProject: ['*.mjs', '*.js', '*.cjs'],
		},
		tsconfigRootDir,
	},
});

/** Lets eslint-plugin-import understand TypeScript paths (`@/*`) and extensions, like eslint-config-next does. */
export const importResolverSettings = (tsconfigRootDir) => ({
	'import/resolver': {
		typescript: {
			project: tsconfigRootDir,
		},
		node: true,
	},
});
