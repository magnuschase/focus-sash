import { defineConfig } from 'tsup';

export default defineConfig((options) => ({
	entry: { index: 'src/lib/index.ts' },
	format: ['esm', 'cjs'],
	dts: true,
	// Watch mode overwrites the previous build: cleaning would leave dependants without type declarations
	// until the first rebuild finishes.
	clean: !options.watch,
	sourcemap: true,
	target: 'node24',
}));
