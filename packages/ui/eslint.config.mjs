import { globalIgnores } from 'eslint/config';
import { createReactConfig } from '@focus-sash/eslint-config/react';

export default [
	...createReactConfig(import.meta.dirname),
	// Third-party components kept verbatim (see src/react-bits/README.md).
	globalIgnores(['src/react-bits/**']),
	// Storybook's build output.
	globalIgnores(['storybook-static/**']),
];
