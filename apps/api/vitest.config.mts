import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

// SWC keeps decorator metadata, which NestJS dependency injection relies on (esbuild drops it).
export default defineConfig({
	plugins: [swc.vite({ module: { type: 'es6' } })],
	test: {
		environment: 'node',
		projects: [
			{
				extends: true,
				test: {
					name: 'unit',
					include: ['src/**/*.test.ts'],
				},
			},
			{
				extends: true,
				test: {
					name: 'integration',
					include: ['test/**/*.test.ts'],
					// One Postgres container (Testcontainers) for the whole run; env is set before any import.
					globalSetup: ['test/globalSetup.ts'],
					setupFiles: ['test/setupEnv.ts'],
					testTimeout: 30_000,
					hookTimeout: 120_000,
					fileParallelism: false,
				},
			},
		],
	},
});
