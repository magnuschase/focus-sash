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
	const email = uniqueEmail('signin');
	await page.goto('/login');
	await page.getByRole('button', { name: /no account yet/ }).click();
	await page.getByLabel('Name').fill('E2E Trainer');
	await page.getByLabel('E-mail').fill(email);
	await page.getByLabel('Password').fill(PASSWORD);
	await page.getByRole('button', { name: 'Create account' }).click();
	await expect(page).not.toHaveURL(/\/login/);

	await page.goto('/user');
	await page.getByRole('button', { name: 'Sign out' }).click();
	await expect(page).toHaveURL(/\/login/);

	await page.getByLabel('E-mail').fill(email);
	await page.getByLabel('Password').fill('not-the-password');
	await page.getByRole('button', { name: 'Sign in' }).click();
	await expect(toasts(page).getByText('Invalid email or password')).toBeVisible();
	await expect(page).toHaveURL(/\/login/);

	await page.getByLabel('Password').fill(PASSWORD);
	await page.getByRole('button', { name: 'Sign in' }).click();
	await expect(page).not.toHaveURL(/\/login/);
});
