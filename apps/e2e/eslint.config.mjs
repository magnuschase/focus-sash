import { globalIgnores } from 'eslint/config';
import { createNodeConfig } from '@focus-sash/eslint-config/node';

export default [
	...createNodeConfig(import.meta.dirname),
	// Playwright's reports and traces.
	globalIgnores(['playwright-report/**', 'test-results/**']),
];
