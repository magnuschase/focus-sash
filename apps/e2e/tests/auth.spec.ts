import { expect } from '@playwright/test';
import { findEmailedLink } from './support/findEmailedLink';
import { PASSWORD } from './support/PASSWORD';
import { signInOnPage } from './support/signInOnPage';
import { signUp } from './support/signUp';
import { signUpOnPage } from './support/signUpOnPage';
import { toasts } from './support/toasts';
import { uniqueEmail } from './support/uniqueEmail';
import { test } from './support/test';

// Password hashes on a development server, next to whatever else is running.
const hashing = { timeout: 20_000 };

test('sends a visitor to sign in, and where they were going once they have', async ({ page }) => {
	test.slow();
	const email = await signUp(page, 'visitor');
	await page.context().clearCookies();

	await page.goto('/teams');
	await expect(page).toHaveURL(/\/login\?next=%2Fteams$/);
	await signInOnPage(page, email, PASSWORD);

	await expect(page).toHaveURL(/\/teams$/, hashing);
	await expect(page.getByRole('heading', { name: 'import a team' })).toBeVisible();
});

test('lets a new account in once its e-mail address is confirmed', async ({ page }) => {
	test.slow();
	const email = uniqueEmail('signup');
	await page.goto('/login');
	await page.getByRole('button', { name: /no account yet/ }).click();
	await page.getByLabel('Name').fill('E2E Trainer');
	await page.getByLabel('E-mail').fill(email);
	await page.getByLabel('Password').fill(PASSWORD);
	await page.getByRole('button', { name: 'Create account' }).click();
	await expect(page.getByRole('heading', { name: 'check your inbox' })).toBeVisible(hashing);

	await page.getByRole('button', { name: /back to sign in/ }).click();
	await signInOnPage(page, email, PASSWORD);
	await expect(page.getByRole('heading', { name: 'confirm your e-mail' })).toBeVisible(hashing);
	await page.getByRole('button', { name: 'Send a new link' }).click();
	await expect(page.getByRole('button', { name: /^Sent/ })).toBeDisabled();

	await page.goto(await findEmailedLink(page, email, 'Confirm your e-mail address'));
	await page.getByRole('link', { name: 'Sign in' }).click();
	await signInOnPage(page, email, PASSWORD);
	await expect(page).not.toHaveURL(/\/login/, hashing);
});

test('says when a confirmation link does not work and offers another', async ({ page }) => {
	await page.goto('/api/auth/verify-email?token=made-up&callbackURL=%2Fconfirm-email');

	await expect(page.getByRole('heading', { name: 'link does not work' })).toBeVisible();
	await page.getByLabel('E-mail').fill(uniqueEmail('nobody'));
	await page.getByRole('button', { name: 'Send a new link' }).click();
	await expect(page.getByRole('heading', { name: 'check your inbox' })).toBeVisible();
});

test('resets a forgotten password with the link in the e-mail', async ({ page }) => {
	test.slow();
	const email = await signUp(page, 'forgot');
	await page.context().clearCookies();
	await page.goto('/login');
	await page.getByRole('link', { name: 'Forgot password?' }).click();
	await page.getByLabel('E-mail').fill(email);
	await page.getByRole('button', { name: 'Send the link' }).click();
	await expect(page.getByRole('heading', { name: 'check your inbox' })).toBeVisible();

	const link = await findEmailedLink(page, email, 'Reset your password');
	await page.goto(link);
	await page.getByLabel('New password').fill('e2e-password-2');
	await page.getByRole('button', { name: 'Change password' }).click();
	await expect(page.getByText('Your password has been changed')).toBeVisible(hashing);

	await signInOnPage(page, email, 'e2e-password-2');
	await expect(page).not.toHaveURL(/\/login/, hashing);

	await page.goto(link);
	await expect(page.getByRole('heading', { name: 'link does not work' })).toBeVisible();
});

test('signs out, refuses a wrong password and signs back in', async ({ page }) => {
	test.slow();
	const email = uniqueEmail('signin');
	const visited: string[] = [];
	page.on('framenavigated', (frame) => visited.push(frame.url()));
	await page.goto('/login');
	await signUpOnPage(page, email);
	await signInOnPage(page, email, PASSWORD);
	await expect(page).not.toHaveURL(/\/login/, hashing);

	await page.goto('/user');
	await page.getByRole('button', { name: 'Sign out' }).click();
	await expect(page).toHaveURL(/\/login/);
	await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();

	await signInOnPage(page, email, 'not-the-password');
	await expect(toasts(page).getByText('Invalid email or password')).toBeVisible(hashing);
	await expect(page).toHaveURL(/\/login/);

	await signInOnPage(page, email, PASSWORD);
	await expect(page).not.toHaveURL(/\/login/, hashing);

	// Signing out on purpose is not a session that expired.
	expect(visited.filter((url) => url.includes('expired='))).toEqual([]);
});

test('deletes an account for good', async ({ page }) => {
	test.slow();
	const email = await signUp(page, 'delete');

	await page.goto('/user');
	await page.getByRole('button', { name: 'Delete account' }).click();
	await page.getByRole('dialog').getByLabel('Password').fill('not-the-password');
	await page.getByRole('button', { name: 'Delete my account' }).click();
	await expect(toasts(page)).toContainText(/password/i, hashing);

	await page.getByRole('dialog').getByLabel('Password').fill(PASSWORD);
	await page.getByRole('button', { name: 'Delete my account' }).click();
	await expect(page).toHaveURL(/\/login$/, hashing);

	await signInOnPage(page, email, PASSWORD);
	await expect(toasts(page)).toContainText(/invalid/i, hashing);
});
