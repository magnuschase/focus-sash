import { test as base, expect } from '@playwright/test';

/**
 * Playwright's test, failing any test whose page throws an error it does not catch, e.g. a failed
 * request left unhandled after its toast was shown.
 */
export const test = base.extend<{ uncaughtErrors: void }>({
	uncaughtErrors: [
		async ({ page }, use) => {
			const errors: string[] = [];
			page.on('pageerror', (error) => errors.push(error.message));
			await use();
			expect(errors).toEqual([]);
		},
		{ auto: true },
	],
});
