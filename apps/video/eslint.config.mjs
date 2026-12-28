import { globalIgnores } from 'eslint/config';
import { createReactConfig } from '@focus-sash/eslint-config/react';

export default [
	...createReactConfig(import.meta.dirname),
	// Plain Node scripts outside the package's TypeScript.
	globalIgnores(['scripts/**', 'public/**', 'out/**']),
];
