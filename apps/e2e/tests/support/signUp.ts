import { expect, type Page } from '@playwright/test';
import { findEmailedLink } from './findEmailedLink';
import { PASSWORD } from './PASSWORD';
import { uniqueEmail } from './uniqueEmail';

/**
 * Signs a new user up through the API, as the page's browser: opens the link in the confirmation
 * e-mail and signs in, so the session cookie lands in the page's context. Returns the user's e-mail.
 */
export const signUp = async (page: Page, label: string) => {
	const email = uniqueEmail(label);
	const signedUp = await page.request.post('/api/auth/sign-up/email', {
		data: { email, password: PASSWORD, name: `E2E ${label}` },
	});
	expect(signedUp.ok()).toBe(true);
	await page.request.get(await findEmailedLink(page, email, 'Confirm your e-mail address'));
	const signedIn = await page.request.post('/api/auth/sign-in/email', {
		data: { email, password: PASSWORD },
	});
	expect(signedIn.ok()).toBe(true);
	return email;
};
