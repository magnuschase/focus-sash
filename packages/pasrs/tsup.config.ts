import { defineConfig } from 'tsup';

export default defineConfig({
	entry: { index: 'src/lib/index.ts' },
	format: ['esm', 'cjs'],
	dts: true,
	clean: true,
	sourcemap: true,
	target: 'node24',
});
