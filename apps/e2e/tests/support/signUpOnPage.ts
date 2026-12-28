import { expect, type Page } from '@playwright/test';
import { findEmailedLink } from './findEmailedLink';
import { PASSWORD } from './PASSWORD';

/**
 * Creates an account with the form of the login page the browser is on, opens the link in the
 * confirmation e-mail and stops at the sign-in form it leads to.
 */
export const signUpOnPage = async (page: Page, email: string) => {
	await page.getByRole('button', { name: /no account yet/ }).click();
	await page.getByLabel('Name').fill('E2E Trainer');
	await page.getByLabel('E-mail').fill(email);
	await page.getByLabel('Password').fill(PASSWORD);
	await page.getByRole('button', { name: 'Create account' }).click();
	await expect(page.getByRole('heading', { name: 'check your inbox' })).toBeVisible({
		timeout: 20_000,
	});

	await page.goto(await findEmailedLink(page, email, 'Confirm your e-mail address'));
	await expect(page.getByRole('heading', { name: 'e-mail confirmed' })).toBeVisible();
	await page.getByRole('link', { name: 'Sign in' }).click();
	await expect(page).toHaveURL(/\/login$/);
};
