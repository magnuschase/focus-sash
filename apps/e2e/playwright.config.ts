import { defineConfig, devices } from '@playwright/test';

/**
 * The web app's flows end to end, in a browser, against a running stack (`pnpm dev` or
 * `docker compose up`, the dex synced). Every test signs up users of its own, so the tests run on
 * any database and alongside each other.
 */
export default defineConfig({
	testDir: './tests',
	fullyParallel: true,
	forbidOnly: Boolean(process.env.CI),
	retries: process.env.CI ? 2 : 0,
	reporter: [['list'], ['html', { open: 'never' }]],
	use: {
		baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:3000',
		trace: 'retain-on-failure',
		screenshot: 'only-on-failure',
	},
	projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
