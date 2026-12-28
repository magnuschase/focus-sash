import type { Page } from '@playwright/test';

/** Fills in and sends the sign-in form the browser is on. */
export const signInOnPage = async (page: Page, email: string, password: string) => {
	await page.getByLabel('E-mail').fill(email);
	await page.getByLabel('Password').fill(password);
	await page.getByRole('button', { name: 'Sign in' }).click();
};
