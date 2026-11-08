import { expect } from '@playwright/test';
import { PASSWORD } from './support/PASSWORD';
import { toasts } from './support/toasts';
import { uniqueEmail } from './support/uniqueEmail';
import { test } from './support/test';

test('sends a visitor to sign in, and where they were going once they have an account', async ({
	page,
}) => {
	await page.goto('/teams');
	await expect(page).toHaveURL(/\/login\?next=%2Fteams$/);

	await page.getByRole('button', { name: /no account yet/ }).click();
	await page.getByLabel('Name').fill('E2E Trainer');
	await page.getByLabel('E-mail').fill(uniqueEmail('signup'));
	await page.getByLabel('Password').fill(PASSWORD);
	await page.getByRole('button', { name: 'Create account' }).click();

	await expect(page).toHaveURL(/\/teams$/);
	await expect(page.getByRole('heading', { name: 'import a team' })).toBeVisible();
});

test('signs out, refuses a wrong password and signs back in', async ({ page }) => {
	// Three password hashes on a development server, next to whatever else is running.
	test.slow();
	const hashing = { timeout: 20_000 };
	const email = uniqueEmail('signin');
	const visited: string[] = [];
	page.on('framenavigated', (frame) => visited.push(frame.url()));
	await page.goto('/login');
	await page.getByRole('button', { name: /no account yet/ }).click();
	await page.getByLabel('Name').fill('E2E Trainer');
	await page.getByLabel('E-mail').fill(email);
	await page.getByLabel('Password').fill(PASSWORD);
	await page.getByRole('button', { name: 'Create account' }).click();
	await expect(page).not.toHaveURL(/\/login/, hashing);

	await page.goto('/user');
	await page.getByRole('button', { name: 'Sign out' }).click();
	await expect(page).toHaveURL(/\/login/);
	await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();

	await page.getByLabel('E-mail').fill(email);
	await page.getByLabel('Password').fill('not-the-password');
	await page.getByRole('button', { name: 'Sign in' }).click();
	await expect(toasts(page).getByText('Invalid email or password')).toBeVisible(hashing);
	await expect(page).toHaveURL(/\/login/);

	await page.getByLabel('Password').fill(PASSWORD);
	await page.getByRole('button', { name: 'Sign in' }).click();
	await expect(page).not.toHaveURL(/\/login/, hashing);

	// Signing out on purpose is not a session that expired.
	expect(visited.filter((url) => url.includes('expired='))).toEqual([]);
});

test('deletes an account for good', async ({ page }) => {
	// Three password hashes on a development server, next to whatever else is running.
	test.slow();
	const hashing = { timeout: 20_000 };
	const email = uniqueEmail('delete');
	await page.goto('/login');
	await page.getByRole('button', { name: /no account yet/ }).click();
	await page.getByLabel('Name').fill('E2E Trainer');
	await page.getByLabel('E-mail').fill(email);
	await page.getByLabel('Password').fill(PASSWORD);
	await page.getByRole('button', { name: 'Create account' }).click();
	await expect(page).not.toHaveURL(/\/login/, hashing);

	await page.goto('/user');
	await page.getByRole('button', { name: 'Delete account' }).click();
	await page.getByRole('dialog').getByLabel('Password').fill('not-the-password');
	await page.getByRole('button', { name: 'Delete my account' }).click();
	await expect(toasts(page)).toContainText(/password/i, hashing);

	await page.getByRole('dialog').getByLabel('Password').fill(PASSWORD);
	await page.getByRole('button', { name: 'Delete my account' }).click();
	await expect(page).toHaveURL(/\/login$/, hashing);

	await page.getByLabel('E-mail').fill(email);
	await page.getByLabel('Password').fill(PASSWORD);
	await page.getByRole('button', { name: 'Sign in' }).click();
	await expect(toasts(page)).toContainText(/invalid/i, hashing);
});
