import { globalIgnores } from 'eslint/config';
import { createNextConfig } from '@focus-sash/eslint-config/next';

export default [
	...createNextConfig(import.meta.dirname),
	// Files served as they are, e.g. the service worker: a plain script outside the app's TypeScript.
	globalIgnores(['public/**']),
];
