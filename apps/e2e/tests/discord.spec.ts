import { expect } from '@playwright/test';
import { test } from './support/test';

test('offers Discord when the API has it and starts from where the user was going', async ({
	page,
}) => {
	await page.route('**/api/v1/auth/providers', (route) =>
		route.fulfill({ json: { discord: true } })
	);
	const started = page.waitForRequest('**/api/auth/sign-in/social');
	await page.route('**/api/auth/sign-in/social', (route) =>
		route.fulfill({ json: { url: '/login', redirect: false } })
	);

	await page.goto('/login?next=/teams');
	await page.getByRole('button', { name: 'Continue with Discord' }).click();

	expect((await started).postDataJSON()).toMatchObject({
		provider: 'discord',
		callbackURL: '/teams',
		errorCallbackURL: '/login?next=%2Fteams',
	});
});

test('hides Discord when the API does not have it', async ({ page }) => {
	const providers = page.waitForResponse('**/api/v1/auth/providers');
	await page.route('**/api/v1/auth/providers', (route) =>
		route.fulfill({ json: { discord: false } })
	);

	await page.goto('/login');
	await providers;

	await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible();
	await expect(page.getByRole('button', { name: 'Continue with Discord' })).toHaveCount(0);
});

test('explains a failed Discord sign-in in its own words', async ({ page }) => {
	await page.goto('/login?error=BANNED_USER&error_description=Call+this+number');

	await expect(page.getByText('This account has been deactivated.')).toBeVisible();
	await expect(page.getByText('Call this number')).toHaveCount(0);

	await page.goto('/login?error=constructor');
	await expect(page.getByText('Could not sign in with Discord. Try again.')).toBeVisible();
});

test('never sends a signed-in user to another site', async ({ page }) => {
	await page.route('**/api/v1/auth/providers', (route) =>
		route.fulfill({ json: { discord: true } })
	);
	const started = page.waitForRequest('**/api/auth/sign-in/social');
	await page.route('**/api/auth/sign-in/social', (route) =>
		route.fulfill({ json: { url: '/login', redirect: false } })
	);

	await page.goto('/login?next=//elsewhere.example');
	await page.getByRole('button', { name: 'Continue with Discord' }).click();

	expect((await started).postDataJSON()).toMatchObject({ callbackURL: '/' });
});
