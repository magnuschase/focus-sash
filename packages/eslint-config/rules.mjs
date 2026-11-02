// Rule overrides shared by every preset (on top of airbnb + typescript-eslint).
export const sharedRules = {
	'no-prototype-builtins': 'off',
	'no-underscore-dangle': 'off',
	'no-use-before-define': [
		'error',
		{
			functions: false,
			classes: true,
			variables: true,
		},
	],
	'import/no-relative-packages': 'off',
	'import/no-extraneous-dependencies': 'off',
	// TypeScript already reports unresolved imports, and the import resolver cannot follow workspace `exports` maps.
	'import/no-unresolved': 'off',
	'promise/always-return': 'off',
	'promise/catch-or-return': [
		1,
		{
			allowFinally: true,
		},
	],
	'new-cap': 'off',
	'import/prefer-default-export': 'off',
	'consistent-return': 'off',
	'no-restricted-syntax': 'off',
	'no-plusplus': 'off',
	'no-console': ['error'],
	'unicode-bom': 'off',
	'no-inner-declarations': 'off',
	'@typescript-eslint/no-unsafe-enum-comparison': 'off',
	'@typescript-eslint/ban-ts-comment': ['off'],
	'@typescript-eslint/naming-convention': [
		'error',
		{
			selector: 'variable',
			format: ['camelCase', 'UPPER_CASE', 'PascalCase', 'snake_case'],
			leadingUnderscore: 'allow',
		},
		{
			selector: 'interface',
			format: ['PascalCase'],

			custom: {
				regex: '^I[A-Z]',
				match: true,
			},
		},
	],
	'@typescript-eslint/no-floating-promises': 'off',
	'@typescript-eslint/no-loss-of-precision': 'warn',
	'@typescript-eslint/no-empty-function': 'warn',
	'@typescript-eslint/no-misused-promises': [
		'error',
		{
			checksVoidReturn: false,
		},
	],
	'@typescript-eslint/no-unsafe-assignment': 'warn',
	'@typescript-eslint/no-unsafe-return': 'warn',
	'@typescript-eslint/no-unsafe-member-access': 'warn',
	'@typescript-eslint/no-explicit-any': 'warn',
	'@typescript-eslint/no-unsafe-argument': 'warn',
	'@typescript-eslint/no-unsafe-call': 'warn',
	'@typescript-eslint/no-non-null-assertion': 'warn',
	'@typescript-eslint/no-non-null-asserted-optional-chain': 'warn',
	'eslint-comments/disable-enable-pair': [
		'warn',
		{
			allowWholeFile: true,
		},
	],
	'@typescript-eslint/lines-between-class-members': 0,
	'@typescript-eslint/no-throw-literal': 0,
	'@typescript-eslint/no-unused-vars': [
		'error',
		{ argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
	],
	'no-continue': 'off',
	'no-promise-executor-return': ['warn'],
};

export const reactRules = {
	'react/function-component-definition': [
		2,
		{
			namedComponents: 'arrow-function',
		},
	],
	'react/require-default-props': 'off',
	'react/jsx-props-no-spreading': 'off',
	'react/prop-types': 'off',
	'react/destructuring-assignment': 'off',
	'react/no-array-index-key': 'off',
	'react/no-unstable-nested-components': ['warn', { allowAsProps: true }],
	'react/react-in-jsx-scope': 'off',
	'jsx-a11y/click-events-have-key-events': 'off',
	'jsx-a11y/control-has-associated-label': 'off',
};

export const ignores = [
	'**/*.d.ts',
	'*.json',
	'**/node_modules/**',
	'**/dist/**',
	'**/.next/**',
	'**/out/**',
	'**/build/**',
	'**/coverage/**',
];
